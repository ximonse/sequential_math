import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import SessionLoadingView from './SessionLoadingView'
import SessionOverlayRouter from './session/SessionOverlayRouter'
import SessionPage from './session/SessionPage'
import { constrainClassPracticeRules } from './session/classPracticeFrame'
import { buildSessionOverlayProps } from './session/sessionOverlayPropsBuilder'
import { usePracticeSessionActions } from './session/usePracticeSessionActions'
import { usePracticeSetupEffects } from './session/usePracticeSetupEffects'
import { usePracticeUiEffects } from './session/usePracticeUiEffects'
import { useStudentSyncStatus } from './session/useStudentSyncStatus'
import {
  createAttentionTracker,
  DEFAULT_BREAK_MINUTES,
  isKnownMode,
  parsePracticeLevel,
  parseTableSet,
  peekNextNcmSkillTag
} from './session/sessionUtils'
import {
  getCurrentStreak,
  getMasteryForOperation,
  getStartOfWeekTimestamp
} from '../../lib/studentProfile'
import { selectNextProblemForProfile } from '../../engine/adaptiveEngine'
import { getOperationLabel, STANDARD_OPERATIONS } from '../../lib/operations'
import { normalizeClassOperations } from '../../lib/classOperations'
import { resolveProblemParentSkill } from '../../lib/mathUtils'
import {
  normalizeProgressionMode
} from '../../lib/progressionModes'
import { getPilotStudentRuntime } from '../../lib/pilotStudentRuntime'
import { generateMathPracticeProblem } from '../../lib/mathPracticeGenerator'
import { isGeometrySkill } from '../../domains/geometry/groups.js'
import { isGeometryPilotScope, isPilotTask } from '../../domains/geometry/pilot.js'
import { countGeometryAssignmentAnswers, isGeometryAssignment, isGeometryFinalLevelPassed } from '../../domains/geometry/progress.js'
import { recordMathPracticeResult } from '../../lib/mathPracticeResults'
import { addMathPracticeSessionResult } from '../../lib/studentProfile'
import { numberBondCoverageKeys, fluencyLevelTargetSec } from '../../lib/coverageFluency'
import { getFluencyPractice, getFluencyLevelRange, getFluencyTarget, isFluencyAssignment, startFluencyLap } from '../../lib/fluencySession'
import { recordTelemetryEvent } from '../../lib/telemetry'
import { assignmentLaunchPath, getAssignmentTarget, markAssignmentCompleted, readAssignmentCompletedAt } from '../../lib/assignmentQueue'
import { useNextAssignment } from './useNextAssignment'
const TABLE_BOSS_URL = 'https://www.youtube.com/watch?v=6jevdk_u8g4'
const ALL_TABLES_BOSS_URL = 'https://youtu.be/86URGgqONvA'
const openTableBossVideo = () => {
  if (typeof window === 'undefined') return false
  try { return Boolean(window.open(TABLE_BOSS_URL, '_blank', 'noopener,noreferrer')) } catch {
    return false
  }
}
const openAllTablesBossVideo = () => {
  if (typeof window === 'undefined') return false
  try { return Boolean(window.open(ALL_TABLES_BOSS_URL, '_blank', 'noopener,noreferrer')) } catch {
    return false
  }
}

function StudentSession() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const [profile, setProfile] = useState(null)
  const [classConfig, setClassConfig] = useState({ classId: '', operations: null })
  const [currentProblem, setCurrentProblem] = useState(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [startTime, setStartTime] = useState(null)
  const [sessionCount, setSessionCount] = useState(0)
  // Break cadence resets after a break; the warm-up ladder must not.
  const [answeredTotal, setAnsweredTotal] = useState(0)
  const [showBreakSuggestion, setShowBreakSuggestion] = useState(false)
  const [pendingBreakSuggestion, setPendingBreakSuggestion] = useState(false)
  const [lastBreakPromptAt, setLastBreakPromptAt] = useState(0)
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(DEFAULT_BREAK_MINUTES)
  const [activeBreakGame, setActiveBreakGame] = useState(null)
  const [showScratchpad, setShowScratchpad] = useState(false)
  const [coarsePointer, setCoarsePointer] = useState(false)
  const [sessionAssignment, setSessionAssignment] = useState(null)
  const [sessionWarmup, setSessionWarmup] = useState(undefined)
  const [sessionError, setSessionError] = useState('')
  const [tableQueue, setTableQueue] = useState([])
  const [tableMilestone, setTableMilestone] = useState(null)
  const [progressionMilestone, setProgressionMilestone] = useState(null)
  const [dailyLevelStreakMilestone, setDailyLevelStreakMilestone] = useState(null)
  const inputRef = useRef(null)
  const attentionRef = useRef(createAttentionTracker())
  const sessionRecentCorrectnessRef = useRef([])
  const sessionTelemetryRef = useRef(null)
  const ncmQueueRef = useRef([])
  const ncmTotalRef = useRef(0)
  const presenceSyncRef = useRef({
    lastSavedAt: 0
  })
  const [ncmRemainingCount, setNcmRemainingCount] = useState(0)
  const [ncmTotalCount, setNcmTotalCount] = useState(0)
  const [ncmCompletedSession, setNcmCompletedSession] = useState(false)
  const mathPracticeProblemsRef = useRef([])
  const fluencyCountRef = useRef(0)
  const [fluencyAnswered, setFluencyAnswered] = useState(0)
  const [fluencyCompleted, setFluencyCompleted] = useState(false)
  const [fluencyPraise, setFluencyPraise] = useState('')
  const [fluencyTopChoice, setFluencyTopChoice] = useState(false)
  const fluencyLapRef = useRef(null)
  const fluencyTopPromptedRef = useRef(false)
  const fluencyTopChoicePendingRef = useRef(false)
  const fluencyPractice = useMemo(() => getFluencyPractice(sessionAssignment, searchParams.get('mode'), searchParams.get('level')), [sessionAssignment, searchParams])
  const fluency = useMemo(() => ({
    assignment: fluencyPractice,
    countRef: fluencyCountRef,
    lapRef: fluencyLapRef,
    topPromptedRef: fluencyTopPromptedRef,
    topChoicePendingRef: fluencyTopChoicePendingRef,
    setAnswered: setFluencyAnswered,
    setCompleted: setFluencyCompleted,
    setPraise: setFluencyPraise,
    setTopChoice: setFluencyTopChoice
  }), [fluencyPractice])
  const mathPracticeSessionStartRef = useRef(Date.now())
  // An assigned exercise is done after its number of tasks (or its own end, e.g. NCM or tables).
  const [assignmentDone, setAssignmentDone] = useState(false)
  const assignmentAnsweredRef = useRef(0)
  const assignmentDonePendingRef = useRef(false)

  const assignmentId = searchParams.get('assignment')
  const assignmentPayload = searchParams.get('assignment_payload')
  const mode = searchParams.get('mode')
  const pilotGoal = mode === 'geometry_plane' ? searchParams.get('pilot') : null
  const progressionMode = normalizeProgressionMode(searchParams.get('pace'))
  const fixedPracticeLevel = parsePracticeLevel(searchParams.get('level'))
  const tableSet = useMemo(() => parseTableSet(searchParams.get('tables')), [searchParams])
  const freeOps = useMemo(() => {
    const raw = searchParams.get('ops')
    return raw ? raw.split(',').filter(Boolean) : []
  }, [searchParams])
  const isTableDrill = tableSet.length > 0
  const syncStatus = useStudentSyncStatus(studentId)
  const classId = String(profile?.classId || '')
  const classAllowedOperations = classConfig.classId === classId ? classConfig.operations : null
  const hasProfile = Boolean(profile)
  useEffect(() => {
    if (!hasProfile) return undefined
    if (!classId) { setClassConfig({ classId: '', operations: STANDARD_OPERATIONS }); return undefined }
    let active = true
    setClassConfig({ classId, operations: null })
    fetch(`/api/class-config?classId=${encodeURIComponent(classId)}`)
      .then(response => { if (!response.ok) throw new Error('Class config unavailable'); return response.json() })
      .then(data => { if (active) setClassConfig({ classId, operations: normalizeClassOperations(data?.enabledOperations) }) })
      .catch(() => { if (active) setClassConfig({ classId, operations: [] }) })
    return () => { active = false }
  }, [hasProfile, classId])
  const allowedFreeOps = useMemo(() => {
    if (!Array.isArray(classAllowedOperations)) return []
    return freeOps.length > 0
      ? freeOps.filter(operation => classAllowedOperations.includes(operation))
      : classAllowedOperations
  }, [freeOps, classAllowedOperations])
  const isLevelFocusMode = !isTableDrill
    && mode
    && isKnownMode(mode)
    && Number.isInteger(fixedPracticeLevel)
  const resetAttentionTracker = useCallback(() => {
    attentionRef.current = createAttentionTracker()
  }, [])

  const completedThisSession = useMemo(() => answeredTotal, [answeredTotal])
  const persistProfile = useCallback((nextProfile, options) => {
    return getPilotStudentRuntime().persistCheckpoint(nextProfile, options)
  }, [])
  const finishAssignment = useCallback(() => {
    if (!profile || !sessionAssignment?.id) return
    markAssignmentCompleted(profile, sessionAssignment)
    void persistProfile(profile, { forceSync: true })
  }, [profile, sessionAssignment, persistProfile])
  const assignmentRun = useMemo(() => ({ answeredRef: assignmentAnsweredRef, pendingRef: assignmentDonePendingRef,
    finish: finishAssignment, setDone: setAssignmentDone }), [finishAssignment])
  const geometryAssignment = isGeometryAssignment(sessionAssignment)
  const geometryAnswered = useMemo(() => geometryAssignment && profile
    ? countGeometryAssignmentAnswers(profile, sessionAssignment, readAssignmentCompletedAt(profile, sessionAssignment.id) + 1)
    : 0, [geometryAssignment, profile, sessionAssignment, sessionCount])
  useEffect(() => {
    if (!geometryAssignment || feedback || assignmentDone) return
    assignmentAnsweredRef.current = geometryAnswered
    if (geometryAnswered >= getAssignmentTarget(sessionAssignment)) {
      finishAssignment()
      setAssignmentDone(true)
    }
  }, [geometryAssignment, geometryAnswered, feedback, assignmentDone, sessionAssignment, finishAssignment])
  const nextAssignment = useNextAssignment(profile, sessionAssignment?.id,
    Boolean(sessionAssignment?.id) && (assignmentDone || fluencyCompleted || ncmCompletedSession))
  const recordMathPracticeAnswer = useCallback((problem, studentAnswer, isCorrect, timeSpentMs) => {
    if (!problem || sessionAssignment?.kind !== 'math_practice') return
    mathPracticeProblemsRef.current.push({
      problem: problem.format || String(problem.problem || ''),
      studentAnswer: String(studentAnswer || '').trim(),
      correctAnswer: problem.correctAnswer || String(problem.answer || ''),
      isCorrect: Boolean(isCorrect),
      timeMs: Math.max(0, Number(timeSpentMs) || 0)
    })
  }, [sessionAssignment])

  const saveMathPracticeResults = useCallback(async () => {
    if (sessionAssignment?.kind !== 'math_practice' || !profile) return
    if (mathPracticeProblemsRef.current.length === 0) return

    const problemDetails = mathPracticeProblemsRef.current
    const totalProblems = problemDetails.length
    const correctAnswers = problemDetails.filter(p => p.isCorrect).length
    const totalTimeMs = problemDetails.reduce((sum, p) => sum + (p.timeMs || 0), 0)

    const sessionData = {
      totalProblems,
      correctAnswers,
      totalTimeMs,
      problemDetails,
      operations: sessionAssignment.operations
    }

    recordMathPracticeResult(profile.studentId, sessionAssignment.id, sessionAssignment.title, sessionData)

    const updatedProfile = addMathPracticeSessionResult(profile, sessionAssignment, sessionData)
    setProfile(updatedProfile)
    void persistProfile(updatedProfile)

    mathPracticeProblemsRef.current = []
  }, [sessionAssignment, profile, persistProfile])

  useEffect(() => {
    return () => {
      saveMathPracticeResults()
    }
  }, [])

  const safeSelectProblem = useCallback((currentProfile, rules) => {
    try {
      if (sessionAssignment?.kind === 'math_practice') {
        setSessionError('')
        const problem = generateMathPracticeProblem(sessionAssignment, Math.random())
        if (!problem) {
          setSessionError('Kunde inte generera uppgift. Försök igen.')
          return null
        }
        return problem
      }

      let nextRules = { ...(rules || {}) }
      if (!sessionAssignment && !isTableDrill && !isGeometrySkill(mode)) {
        const frame = constrainClassPracticeRules(nextRules, classAllowedOperations, freeOps, allowedFreeOps)
        if (frame.status === 'loading') return null
        if (frame.status !== 'ready') {
          const messages = {
            unavailable: 'Kunde inte läsa klassens räknesätt. Gå tillbaka och försök igen.',
            disallowed_link: 'Inget av länkens räknesätt är aktivt för klassen.',
            disallowed_operation: 'Det här räknesättet är inte aktivt för klassen.'
          }
          setSessionError(messages[frame.status])
          return null
        }
        nextRules = frame.rules
      }
      if (fluencyPractice && (fluencyPractice.problemTypes.every(type => type === 'number_bonds') || fluencyLapRef.current)) {
        fluencyLapRef.current ??= startFluencyLap(fluencyPractice)
        nextRules.forcedLevel = fluencyLapRef.current.level
        nextRules.levelRange = getFluencyLevelRange(fluencyPractice)
        delete nextRules.startAtLowestUnmastered
        delete nextRules.lockToMasteryFloor
      }
      setSessionError('')
      if (sessionAssignment?.kind === 'ncm') {
        const preferredSkillTag = peekNextNcmSkillTag(ncmQueueRef.current)
        if (preferredSkillTag) {
          nextRules.ncmPreferredSkillTag = preferredSkillTag
        }
      }
      if (sessionAssignment?.geometryPilot) {
        nextRules.geometryPilot = { assignmentId: sessionAssignment.id, assignmentKey: sessionAssignment.geometryPilot,
          since: readAssignmentCompletedAt(currentProfile, sessionAssignment.id) }
      } else if (!sessionAssignment && isGeometryPilotScope(pilotGoal)) {
        nextRules.geometryPilot = { goalId: pilotGoal, frameId: sessionTelemetryRef.current?.sessionId || '' }
      }
      return selectNextProblemForProfile(currentProfile, nextRules)
    } catch (err) {
      console.error('Problem selection failed', err)
      setSessionError('Kunde inte ladda nästa uppgift. Försök igen.')
      return null
    }
  }, [sessionAssignment, isTableDrill, mode, classAllowedOperations, freeOps, allowedFreeOps, fluencyPractice, pilotGoal])

  usePracticeSetupEffects({
    studentId,
    navigate,
    location,
    mode,
    assignmentId,
    assignmentPayload,
    progressionMode,
    tableSet,
    fixedPracticeLevel,
    isTableDrill,
    profile,
    setProfile,
    currentProblem,
    setCurrentProblem,
    feedback,
    setFeedback,
    setAnswer,
    setStartTime,
    setSessionCount,
    sessionAssignment,
    setSessionAssignment,
    sessionWarmup,
    setSessionWarmup,
    setTableQueue,
    tableQueue,
    setTableMilestone,
    setProgressionMilestone,
    setPendingBreakSuggestion,
    setCoarsePointer,
    resetAttentionTracker,
    sessionRecentCorrectnessRef,
    sessionTelemetryRef,
    ncmQueueRef,
    ncmTotalRef,
    setNcmTotalCount,
    setNcmRemainingCount,
    setNcmCompletedSession,
    completedThisSession,
    safeSelectProblem,
    freeOps: allowedFreeOps,
    persistProfile
  })

  const {
    goToNextProblem,
    handleSubmit,
    handleTakeBreak,
    goToNextProblemAfterBreakSuggestion,
    closeBreakGameAndContinue,
    openBreakGame,
    continueAfterMilestone
  } = usePracticeSessionActions({
    setAnsweredTotal,
    profile,
    classIdAtAttempt: profile?.classId || null,
    currentProblem,
    answer,
    startTime,
    mode,
    fixedPracticeLevel,
    progressionMode,
    isLevelFocusMode,
    isTableDrill,
    tableQueue,
    tableMilestone,
    sessionAssignment,
    sessionWarmup,
    completedThisSession,
    tableSet,
    pendingBreakSuggestion,
    sessionCount,
    lastBreakPromptAt,
    studentId,
    navigate,
    resetAttentionTracker,
    safeSelectProblem,
    openTableBossVideo,
    openAllTablesBossVideo,
    sessionTelemetryRef,
    sessionRecentCorrectnessRef,
    attentionRef,
    ncmQueueRef,
    ncmTotalRef,
    setCurrentProblem,
    setAnswer,
    setFeedback,
    setStartTime,
    setSessionCount,
    setShowBreakSuggestion,
    setPendingBreakSuggestion,
    setBreakDurationMinutes,
    setActiveBreakGame,
    setNcmCompletedSession,
    setNcmRemainingCount,
    setProgressionMilestone,
    setTableQueue,
    setTableMilestone,
    setLastBreakPromptAt,
    setDailyLevelStreakMilestone,
    freeOps: allowedFreeOps,
    fluency,
    assignmentRun,
    persistProfile,
    recordMathPracticeAnswer
  })

  usePracticeUiEffects({
    profile,
    currentProblem,
    feedback,
    inputRef,
    coarsePointer,
    goToNextProblem,
    showBreakSuggestion,
    tableMilestone,
    progressionMilestone,
    dailyLevelStreakMilestone,
    attentionRef,
    presenceSyncRef,
    persistProfile
  })

  if (!profile) {
    return <SessionLoadingView />
  }

  const goHome = () => navigate(`/student/${studentId}`)
  // A new lap keeps every saved result and mastery; only this session's climb restarts.
  const restartFluencyLap = () => {
    recordTelemetryEvent(profile, 'fluency_lap_restarted', {
      sessionId: sessionTelemetryRef.current?.sessionId || ''
    })
    fluencyLapRef.current = startFluencyLap(fluencyPractice)
    fluencyTopPromptedRef.current = false
    fluencyCountRef.current = 0
    setFluencyAnswered(0)
    setFluencyCompleted(false)
    setFluencyTopChoice(false)
    goToNextProblem()
  }
  const quitAfterFluencyTop = () => {
    void persistProfile(profile, { forceSync: true })
    goHome()
  }
  const overlayProps = buildSessionOverlayProps({
    activeBreakGame,
    showBreakSuggestion,
    breakGames: !sessionAssignment || sessionAssignment.breakGames === true,
    tableMilestone,
    ncmCompletedSession,
    fluencyCompleted,
    fluencyTotal: fluencyAnswered,
    fluencyTopChoice,
    fluencyStartLevel: getFluencyLevelRange(fluencyPractice)[0],
    onRestartFluencyLap: restartFluencyLap,
    onQuitAfterFluencyTop: quitAfterFluencyTop,
    assignmentDone,
    assignmentTitle: sessionAssignment?.title || '',
    assignmentTarget: getAssignmentTarget(sessionAssignment),
    nextAssignment,
    onNextAssignment: () => navigate(assignmentLaunchPath(studentId, nextAssignment)),
    sessionAssignmentKind: sessionAssignment?.kind,
    progressionMilestone,
    feedback,
    dailyLevelStreakMilestone,
    sessionCount,
    breakDurationMinutes,
    openBreakGame,
    handleTakeBreak,
    goToNextProblemAfterBreakSuggestion,
    continueAfterMilestone,
    ncmTotalCount,
    ncmRemainingCount,
    goHome,
    searchParams,
    setProgressionMilestone,
    setDailyLevelStreakMilestone,
    navigate,
    studentId,
    studentName: profile.displayAlias,
    classId: profile.classId || null,
    goToNextProblem,
    closeBreakGameAndContinue,
    tableBossUrl: TABLE_BOSS_URL,
    allTablesBossUrl: ALL_TABLES_BOSS_URL
  })
  if (overlayProps) {
    // Overlays replace the session page, so they carry the pupil surface for theme colours.
    return <div className="student-role-surface contents"><SessionOverlayRouter {...overlayProps} /></div>
  }

  const streak = getCurrentStreak(profile)
  const currentOperation = resolveProblemParentSkill(currentProblem, { fallback: 'addition' })
  const weekStart = getStartOfWeekTimestamp()
  const masteredHistorical = getMasteryForOperation(profile, currentOperation)
  const masteredThisWeek = getMasteryForOperation(profile, currentOperation, { since: weekStart })
  const geometryCompleted = currentProblem?.domain === 'geometry' && !isPilotTask(currentProblem.values?.geometryTaskId) && !pilotGoal && !sessionAssignment?.geometryPilot && isGeometryFinalLevelPassed(
    profile.problemLog?.length ? profile.problemLog : profile.recentProblems, currentProblem.skill)
  const revisitingMasteredLevel = isLevelFocusMode
    && getMasteryForOperation(profile, mode).includes(fixedPracticeLevel)

  const continueAdaptively = () => {
    const params = new URLSearchParams(searchParams)
    params.delete('level')
    setCurrentProblem(null)
    setFeedback(null)
    setAnswer('')
    navigate(`/student/${studentId}/practice?${params.toString()}`, { replace: true })
  }

  return (
    <SessionPage
      studentId={studentId}
      profileName={profile.displayAlias}
      sessionCount={sessionCount}
      streak={streak}
      onExit={() => {
        if (profile) void persistProfile(profile, { forceSync: true })
        goHome()
      }}
      sessionAssignment={sessionAssignment}
      mode={mode}
      tableSet={tableSet}
      progressionMode={progressionMode}
      fixedPracticeLevel={fixedPracticeLevel}
      revisitingMasteredLevel={revisitingMasteredLevel}
      onContinueAdaptively={continueAdaptively}
      sessionError={sessionError}
      currentProblem={currentProblem}
      geometryCompleted={geometryCompleted}
      feedback={feedback}
      answer={answer}
      onInputChange={setAnswer}
      onSubmit={handleSubmit}
      onNext={goToNextProblem}
      inputRef={inputRef}
      coarsePointer={coarsePointer}
      showScratchpad={showScratchpad}
      onToggleScratchpad={() => setShowScratchpad(prev => !prev)}
      currentOperationLabel={getOperationLabel(mode || currentOperation)}
      masteredHistorical={masteredHistorical}
      masteredThisWeek={masteredThisWeek}
      syncStatus={syncStatus}
      remainingCount={geometryAssignment ? Math.max(0, getAssignmentTarget(sessionAssignment) - geometryAnswered)
        : isFluencyAssignment(sessionAssignment) ? Math.max(0, getFluencyTarget(sessionAssignment) - fluencyAnswered) : null}
      fluencyProgress={fluencyLapRef.current && currentProblem?.skill === 'number_bonds'
        ? `Nivå ${fluencyLapRef.current.level} · ${Object.keys(fluencyLapRef.current.samples || {}).length}/${numberBondCoverageKeys(fluencyLapRef.current.level).length} talpar · mål under ${fluencyLevelTargetSec(fluencyLapRef.current.level)} s i snitt` : ''}
      praise={fluencyPraise}
    />
  )
}

export default StudentSession
