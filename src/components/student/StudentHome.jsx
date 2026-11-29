import { summarizeGeometryPilot } from '../../domains/geometry/pilot.js'
import { summarizeGeometryProgress } from '../../domains/geometry/statistics.js'
import { summarizeConceptProgress } from '../../lib/conceptPractice.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getOperationLabel, OPERATION_LABELS, STANDARD_OPERATIONS, ALL_LEVELS as LEVELS } from '../../lib/operations'
import { normalizeClassOperations } from '../../lib/classOperations'
import { computeOperationMasteryBoards, getPreferredProblemSource } from '../../lib/masteryCalculation'
import { decodeAssignmentPayload, encodeAssignmentPayload, getActiveAssignment, getAssignmentById } from '../../lib/assignments'
import { normalizeProgressionMode } from '../../lib/progressionModes'
import { markStudentPresence, PRESENCE_HEARTBEAT_MS, PRESENCE_SAVE_THROTTLE_MS } from '../../lib/studentPresence'
import { incrementTelemetryDailyMetric, recordTelemetryEvent } from '../../lib/telemetry'
import { getPilotStudentRuntime } from '../../lib/pilotStudentRuntime'
import { logoutStudentSession } from '../../lib/studentSessionClient'
import { fetchStudentActiveAssignments, fetchStudentDiagnosticAssignments } from '../../lib/studentSessionClient'
import { assignmentLaunchPath, markAssignmentCompleted, splitAssignments } from '../../lib/assignmentQueue'
import StudentHomeAssignments from './StudentHomeAssignments'
import StudentDiagnosticCollections from './StudentDiagnosticCollections'
import { useStudentSyncStatus } from './session/useStudentSyncStatus'
import StudentSyncStatus from './session/StudentSyncStatus'
import FloatingNotices from './session/FloatingNotices'
import StudentHomeProgressCard from './StudentHomeProgressCard'
import StudentHomeTableDrillCard from './StudentHomeTableDrillCard'
import StudentHomeTicketCard from './StudentHomeTicketCard'
import StudentHomeTrainingOptionsCard from './StudentHomeTrainingOptionsCard'
import FocusActivity from './FocusActivity'
import { mapBoardsToMultiPeriodStatus, buildPracticePath, buildTableStatus, getTableStatusClass, MASTERY_MIN_ATTEMPTS, MASTERY_MIN_SUCCESS_RATE, TABLES } from './studentHomeUtils'

function StudentHome() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const syncStatus = useStudentSyncStatus(studentId)
  const [profile, setProfile] = useState(null)
  const [classConfig, setClassConfig] = useState({ classId: '', operations: null })
  const [assignment, setAssignment] = useState(null)
  // Active assignments from every class and group; null until the server answers.
  const [targetAssignments, setTargetAssignments] = useState(null)
  const [focusOpen, setFocusOpen] = useState(false)
  // An assigned focus exercise opens here; focusDone offers the next assignment afterwards.
  const [focusAssignment, setFocusAssignment] = useState(null)
  const [focusDone, setFocusDone] = useState(null)
  const [progressVersion, setProgressVersion] = useState(0)
  const [diagnosticAssignments, setDiagnosticAssignments] = useState([])
  const diagnosticProfileId = profile?.studentId
  const [selectedTables, setSelectedTables] = useState([])
  const presenceSyncRef = useRef({
    lastSavedAt: 0
  })

  const assignmentId = searchParams.get('assignment')
  const assignmentPayload = searchParams.get('assignment_payload')
  const mode = searchParams.get('mode')
  const requestedPace = normalizeProgressionMode(searchParams.get('pace'), '')
  const ticketId = searchParams.get('ticket')
  const ticketPayload = searchParams.get('ticket_payload')

  const persistProfile = useCallback((nextProfile, options) => {
    return getPilotStudentRuntime().persistCheckpoint(nextProfile, options)
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      const bootstrapped = await getPilotStudentRuntime().bootstrap(studentId)
      if (!active) return
      if (!bootstrapped.ok) { navigate('/', { replace: true }); return }
      setProfile(bootstrapped.profile)
    })()
    return () => { active = false }
  }, [studentId, navigate])

  useEffect(() => {
    if (!diagnosticProfileId) return undefined
    let active = true
    void fetchStudentDiagnosticAssignments().then(result => {
      if (active && result.ok) setDiagnosticAssignments(result.assignments)
    })
    return () => { active = false }
  }, [diagnosticProfileId])

  useEffect(() => {
    if (!studentId) return
    if (ticketId) {
      const params = new URLSearchParams()
      params.set('ticket', ticketId)
      if (ticketPayload) params.set('ticket_payload', ticketPayload)
      navigate(`/student/${studentId}/ticket?${params.toString()}`, { replace: true })
      return
    }
    if (!assignmentId && !assignmentPayload && !mode && !requestedPace) return

    const params = new URLSearchParams()
    if (assignmentId) params.set('assignment', assignmentId)
    if (assignmentPayload) params.set('assignment_payload', assignmentPayload)
    if (mode) params.set('mode', mode)
    if (requestedPace) params.set('pace', requestedPace)

    // Links and QR codes route by kind; a focus exercise opens on this page.
    const decodedAssignment = decodeAssignmentPayload(assignmentPayload) || (assignmentId ? getAssignmentById(assignmentId) : null)
    if (decodedAssignment?.kind === 'focus') {
      setFocusAssignment(decodedAssignment)
      navigate(`/student/${studentId}`, { replace: true })
      return
    }
    if (decodedAssignment) {
      const target = new URL(assignmentLaunchPath(studentId, decodedAssignment), window.location.origin)
      if (mode && !target.searchParams.has('mode')) target.searchParams.set('mode', mode)
      if (requestedPace) target.searchParams.set('pace', requestedPace)
      navigate(`${target.pathname}${target.search}`, { replace: true })
      return
    }

    navigate(`/student/${studentId}/practice?${params.toString()}`, { replace: true })
  }, [studentId, assignmentId, assignmentPayload, mode, requestedPace, ticketId, ticketPayload, navigate])

  const classId = String(profile?.classId || '')
  const enabledOperations = classConfig.classId === classId ? classConfig.operations : null
  // Inget visas för eleven som läraren inte slått på för klassen. Kräver att
  // konfigurationen är läst för rätt klass, så inget blinkar fram innan svaret kommit.
  const classFlag = name => classId !== '' && classConfig.classId === classId && classConfig[name] === true
  // Gick konfigurationen inte att läsa vet vi inte vad som är påslaget. Då behålls
  // Fokuspunkten, som är en lugnande aktivitet och inte ska falla bort vid ett
  // nätverksfel. Under laddning är operations null; vid fel är den en tom lista.
  const classConfigFailed = classConfig.classId === classId && classConfig.ready !== true
    && Array.isArray(classConfig.operations) && classConfig.operations.length === 0
  useEffect(() => {
    if (!classId) { setClassConfig({ classId: '', operations: STANDARD_OPERATIONS, ready: true }); return }
    let active = true
    setClassConfig({ classId, operations: null })
    fetch(`/api/class-config?classId=${encodeURIComponent(classId)}`)
      .then(r => { if (!r.ok) throw new Error('Class config unavailable'); return r.json() })
      .then(data => { if (active) setClassConfig({ classId, ready: true, operations: normalizeClassOperations(data?.enabledOperations), talbildEnabled: data?.talbildEnabled === true,
        geometryEnabled: data?.geometryEnabled === true, conceptEnabled: data?.conceptEnabled === true,
        focusEnabled: data?.focusEnabled === true,
        assignmentPayload: String(data?.activeAssignmentPayload || '') }) })
      .catch(() => { if (active) setClassConfig({ classId, operations: [] }) })
    return () => { active = false }
  }, [classId])

  useEffect(() => {
    if (!diagnosticProfileId) return undefined
    let active = true
    void fetchStudentActiveAssignments().then(result => {
      if (!active) return
      // On failure the class's newest assignment from class-config still shows.
      setTargetAssignments(result.ok ? result.assignments : false)
    })
    return () => { active = false }
  }, [diagnosticProfileId])

  useEffect(() => {
    const resolve = setAssignment
    const fromPayload = decodeAssignmentPayload(assignmentPayload)
    if (assignmentId) {
      if (fromPayload && String(fromPayload.id) === String(assignmentId)) {
        resolve(fromPayload)
        return
      }
      resolve(getAssignmentById(assignmentId))
      return
    }
    if (fromPayload) {
      resolve(fromPayload)
      return
    }
    // "Aktivera för alla" is stored on the pupil's class on the server.
    const classAssignment = classConfig.classId === classId ? decodeAssignmentPayload(classConfig.assignmentPayload) : null
    resolve(classAssignment || getActiveAssignment())
  }, [assignmentId, assignmentPayload, classConfig, classId])

  const homeItems = useMemo(() => (Array.isArray(targetAssignments) ? targetAssignments
    : assignment ? [{ payload: encodeAssignmentPayload(assignment), activatedAt: 0 }] : []), [targetAssignments, assignment])
  const personalAssignmentIds = useMemo(() => new Set(homeItems
    .filter(item => item?.source?.type === 'student')
    .map(item => decodeAssignmentPayload(item.payload)?.id).filter(Boolean)), [homeItems])
  // progressVersion re-reads completions written into the profile object.
  const { todo: todoAssignments, done: doneAssignments } = useMemo(
    () => splitAssignments(profile, homeItems), [profile, homeItems, progressVersion]) // eslint-disable-line react-hooks/exhaustive-deps

  const updateHomePresence = useCallback((options = {}) => {
    if (!profile) return
    const now = Date.now()
    markStudentPresence(profile, {
      now,
      page: 'home',
      interaction: options.interaction === true,
      inFocus: typeof options.inFocus === 'boolean' ? options.inFocus : undefined
    })

    const force = options.force === true
    if (!force && (now - presenceSyncRef.current.lastSavedAt) < PRESENCE_SAVE_THROTTLE_MS) {
      return
    }
    void persistProfile(profile, { presenceOnly: true })
    presenceSyncRef.current.lastSavedAt = now
  }, [profile, persistProfile])

  useEffect(() => {
    if (!profile) return undefined

    updateHomePresence({ force: true, interaction: true })

    const onVisibilityChange = () => updateHomePresence({ force: true })
    const onFocus = () => updateHomePresence({ force: true })
    const onBlur = () => updateHomePresence({ force: true, inFocus: false })
    const onInteraction = () => updateHomePresence({ interaction: true })

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)
    window.addEventListener('pointerdown', onInteraction)
    window.addEventListener('keydown', onInteraction)
    window.addEventListener('touchstart', onInteraction)

    const heartbeat = setInterval(() => {
      updateHomePresence()
    }, PRESENCE_HEARTBEAT_MS)

    return () => {
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointerdown', onInteraction)
      window.removeEventListener('keydown', onInteraction)
      window.removeEventListener('touchstart', onInteraction)
      updateHomePresence({ force: true, inFocus: false })
    }
  }, [profile, updateHomePresence])

  const operationKeys = useMemo(() => enabledOperations || [], [enabledOperations])

  const operationMasteryBoards = useMemo(() => {
    if (!profile) return []
    const source = getPreferredProblemSource(profile)
    const boards = computeOperationMasteryBoards(source, operationKeys, LEVELS)
    return mapBoardsToMultiPeriodStatus(boards)
  }, [profile, operationKeys])

  const operationProgress = useMemo(() => {
    const result = {}
    for (const board of operationMasteryBoards) {
      const total = board.historical.length
      const mastered = board.historical.filter(item =>
        item.status === 'mastered_weekly' || item.status === 'mastered_monthly' || item.status === 'mastered_old'
      ).length
      result[board.operation] = {
        ratio: total > 0 ? mastered / total : 0,
        mastered,
        total
      }
    }
    return result
  }, [operationMasteryBoards])

  const tableStatus = useMemo(() => buildTableStatus(profile), [profile])
  const geometryProgress = useMemo(() => summarizeGeometryProgress(profile), [profile])
  const geometryPilot = useMemo(() => summarizeGeometryPilot(profile), [profile])
  const conceptProgress = useMemo(() => summarizeConceptProgress(profile), [profile])

  const startGeometryPractice = (skill, goal) => navigate('/student/' + studentId + '/practice?' + new URLSearchParams({ mode: skill, ...(goal ? { pilot: goal } : {}) }))
  const startConceptPractice = deckId => navigate('/student/' + studentId + '/concepts/' + deckId)

  const handleStudentLogout = () => {
    if (profile) {
      void persistProfile(profile, { forceSync: true })
    }
    void logoutStudentSession()
    void getPilotStudentRuntime().close()
    navigate('/')
  }

  const toggleTable = (table) => {
    setSelectedTables(prev => (
      prev.includes(table)
        ? prev.filter(item => item !== table)
        : [...prev, table].sort((a, b) => a - b)
    ))
  }


  const startTableDrill = () => {
    if (selectedTables.length === 0) return
    const now = Date.now()
    recordTelemetryEvent(profile, 'practice_launch_table_drill', {
      tables: selectedTables
    }, now)
    incrementTelemetryDailyMetric(profile, 'practice_launches', 1, now)
    void persistProfile(profile)
    const params = new URLSearchParams()
    params.set('mode', 'multiplication')
    params.set('tables', selectedTables.join(','))
    navigate(`/student/${studentId}/practice?${params.toString()}`)
  }

  const startLevelPractice = useCallback((operation, level) => {
    if (!profile) return
    if (!Object.prototype.hasOwnProperty.call(OPERATION_LABELS, operation)) return
    if (!Number.isInteger(level) || level < 1 || level > 12) return

    const now = Date.now()
    recordTelemetryEvent(profile, 'practice_launch_level_focus', {
      operation,
      level
    }, now)
    incrementTelemetryDailyMetric(profile, 'practice_launches', 1, now)
    void persistProfile(profile)
    navigate(buildPracticePath(studentId, {
      mode: operation,
      level
    }))
  }, [profile, navigate, studentId, persistProfile])

  const startFreePractice = () => {
    if (operationKeys.length === 0) return
    const now = Date.now()
    recordTelemetryEvent(profile, 'practice_launch_free', {}, now)
    incrementTelemetryDailyMetric(profile, 'practice_launches', 1, now)
    void persistProfile(profile)
    navigate(buildPracticePath(studentId, {
      ops: operationKeys
    }))
  }

  const startOperationPractice = (operation) => {
    if (!operationKeys.includes(operation)) return
    const now = Date.now()
    recordTelemetryEvent(profile, 'practice_launch_operation', {
      operation
    }, now)
    incrementTelemetryDailyMetric(profile, 'practice_launches', 1, now)
    void persistProfile(profile)
    navigate(buildPracticePath(studentId, {
      mode: operation
    }))
  }

  const startTalbild = () => {
    void persistProfile(profile)
    navigate(`/student/${studentId}/subitizing`)
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl text-gray-600">Laddar...</p>
      </div>
    )
  }

  const finishFocusAssignment = () => {
    markAssignmentCompleted(profile, focusAssignment)
    void persistProfile(profile, { forceSync: true })
    setProgressVersion(value => value + 1)
    setFocusDone(focusAssignment)
  }
  const nextAfterFocus = focusDone ? todoAssignments.find(item => item.id !== focusDone.id) || null : null
  const activeTicketPayload = profile?.ticketInbox?.activePayload || null
  const activeTicketEncoded = String(profile?.ticketInbox?.activeEncoded || '')
  const activeTicketResponse = activeTicketPayload
    ? (Array.isArray(profile.ticketResponses)
      ? profile.ticketResponses.find(item => item.dispatchId === activeTicketPayload.dispatchId) || null
      : null)
    : null
  const classLabel = String(profile.className || '').trim()
  const handleOpenActiveTicket = () => {
    if (!activeTicketPayload) return
    const params = new URLSearchParams()
    params.set('ticket', activeTicketPayload.dispatchId || '')
    if (activeTicketEncoded) params.set('ticket_payload', activeTicketEncoded)
    const now = Date.now()
    recordTelemetryEvent(profile, 'ticket_open_from_home', {
      dispatchId: activeTicketPayload.dispatchId || '',
      kind: activeTicketPayload.kind || 'start'
    }, now)
    incrementTelemetryDailyMetric(profile, 'ticket_launches', 1, now)
    void persistProfile(profile)
    navigate(`/student/${studentId}/ticket?${params.toString()}`)
  }
  const handleStartAssignmentOrFree = (item = null) => {
    if (!item && operationKeys.length === 0) return
    const now = Date.now()
    recordTelemetryEvent(profile, 'practice_launch_assignment_or_free', {
      assignmentId: item?.id || ''
    }, now)
    incrementTelemetryDailyMetric(profile, 'practice_launches', 1, now)
    void persistProfile(profile)
    if (item?.kind === 'focus') {
      setFocusDone(null)
      setFocusAssignment(item)
      return
    }
    if (item) {
      navigate(assignmentLaunchPath(studentId, item))
      return
    }
    navigate(buildPracticePath(studentId, {
      ops: operationKeys
    }))
  }

  return (
    <div className="min-h-screen student-role-surface py-8">
      {focusAssignment
        ? <FocusActivity key={focusAssignment.id} studentId={studentId} initialMode={focusAssignment.focusMode}
          onCompleted={finishFocusAssignment} onClose={() => setFocusAssignment(null)} />
        : focusOpen && <FocusActivity studentId={studentId} onClose={() => setFocusOpen(false)} />}
      <div inert={focusAssignment || focusOpen ? true : undefined} className="max-w-3xl mx-auto px-4">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Hej {profile.displayAlias || 'elev'}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              <span>Din matteöversikt</span>
              {classLabel ? <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">Klass {classLabel}</span> : null}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleStudentLogout}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Logga ut
            </button>
          </div>
        </div>
        <FloatingNotices><StudentSyncStatus status={syncStatus} /></FloatingNotices>
        {(classFlag('focusEnabled') || classConfigFailed) && <button onClick={() => setFocusOpen(true)} className="mb-4 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-left font-semibold text-gray-800 focus-visible:outline-2 focus-visible:outline-gray-800">Fokuspunkten – 2 min<span className="mt-1 block text-sm font-normal text-gray-500">Frivillig fokusuppvärmning</span></button>}

        {diagnosticAssignments.length > 0 && <StudentDiagnosticCollections assignments={diagnosticAssignments} studentId={studentId} />}

        {activeTicketPayload && !activeTicketResponse && (
          <StudentHomeTicketCard
            activeTicketPayload={activeTicketPayload}
            activeTicketResponse={activeTicketResponse}
            onOpenTicket={handleOpenActiveTicket}
          />
        )}

        {focusDone && !focusAssignment && <section role="status" className="mb-4 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-900">{focusDone.title} är klar ✓</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {nextAfterFocus && <button type="button" onClick={() => handleStartAssignmentOrFree(nextAfterFocus)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg">Nästa uppdrag: {nextAfterFocus.title}</button>}
            <button type="button" onClick={() => setFocusDone(null)}
              className="px-4 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 font-semibold rounded-lg">Stanna på startsidan</button>
          </div>
        </section>}

        {(!activeTicketPayload || activeTicketResponse) && <StudentHomeAssignments
          todo={todoAssignments}
          personalIds={personalAssignmentIds}
          done={doneAssignments}
          onStart={item => handleStartAssignmentOrFree(item)}
        />}

        {enabledOperations?.length === 0 && (
          <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Kunde inte läsa klassens räknesätt. Uppdatera sidan och försök igen.
          </p>
        )}

        <section aria-labelledby="free-practice-title" className="bg-white border-2 border-blue-200 rounded-xl p-4 sm:p-5 mb-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="free-practice-title" className="text-lg font-semibold text-gray-800">Fri träning</h2>
              <p className="text-sm text-gray-600 mt-1">Blandad träning på din nivå.</p>
            </div>
            <button type="button" onClick={startFreePractice} disabled={operationKeys.length === 0}
              className="px-4 py-2 rounded-lg text-white text-sm font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300">
              Fri träning
            </button>
          </div>
        </section>

        <StudentHomeTableDrillCard
          tables={TABLES}
          selectedTables={selectedTables}
          tableStatus={tableStatus}
          onToggleTable={toggleTable}
          getTableStatusClass={getTableStatusClass}
          onStartTableDrill={startTableDrill}
        />

        <details className="bg-white border border-gray-200 rounded-xl mb-4">
          <summary className="cursor-pointer select-none px-4 py-3 font-semibold text-gray-700">Välj annan träning</summary>
          <div className="px-4 pb-4">
            <StudentHomeTrainingOptionsCard
              operationKeys={operationKeys}
              onStartOperationPractice={startOperationPractice}
              getOperationLabel={getOperationLabel}
              operationProgress={operationProgress}
              talbildEnabled={classFlag('talbildEnabled')}
              onStartTalbild={startTalbild}
              onStartGeometryPractice={classFlag('geometryEnabled') ? startGeometryPractice : undefined}
              onStartConceptPractice={classFlag('conceptEnabled') ? startConceptPractice : undefined}
            />
          </div>
        </details>

        <details className="bg-white border border-gray-200 rounded-xl mb-4">
          <summary className="cursor-pointer select-none px-4 py-3 font-semibold text-gray-700">Se mina framsteg</summary>
          <div className="px-4 pb-4">
            <StudentHomeProgressCard
              operationMasteryBoards={operationMasteryBoards}
              onSelectLevel={startLevelPractice}
              geometryProgress={classFlag('geometryEnabled') ? geometryProgress : null}
              geometryPilot={classFlag('geometryEnabled') ? geometryPilot : null}
              conceptProgress={classFlag('conceptEnabled') ? conceptProgress : null}
              onStartGeometryPractice={classFlag('geometryEnabled') ? startGeometryPractice : undefined}
              onStartConceptPractice={classFlag('conceptEnabled') ? startConceptPractice : undefined}
              masteryMinAttempts={MASTERY_MIN_ATTEMPTS}
              masteryMinSuccessRate={MASTERY_MIN_SUCCESS_RATE}
            />
          </div>
        </details>

      </div>
    </div>
  )
}

export default StudentHome
