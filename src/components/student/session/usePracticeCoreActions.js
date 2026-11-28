import { useCallback, useRef } from 'react'
import { addProblemResult } from '../../../lib/studentProfile'
import { createWalEntry } from '../../../lib/syncWal'
import { getPilotStudentRuntime } from '../../../lib/pilotStudentRuntime'
import {
  adjustDifficulty,
  shouldSuggestBreak
} from '../../../lib/difficultyAdapter'
import {
  incrementTelemetryDailyMetric,
  recordTelemetryEvent
} from '../../../lib/telemetry'
import { buildProblemNoveltyDescriptor, scoreCandidateNovelty } from '../../../lib/problemNovelty'
import { resolveProblemOperation } from '../../../lib/mathUtils'
import { buildTrainingContext } from '../../../lib/trainingContext'
import {
  createTableProblem,
  finalizeAttentionSnapshot,
  getBreakPolicy,
  createTableQueue,
  getOperationLevelMasteryStatus,
  getSessionRules,
  isKnownMode,
  isMixedTrainingSession,
  markNcmSkillCompleted,
  recordTableCompletion,
  shouldTriggerAllTablesBoss,
  shouldTriggerDailyBoss,
  markAllTablesBossShown,
  markDailyBossShown,
  markLevelStreakVideoShown,
  shouldTriggerLevelStreakVideo
} from './sessionUtils'
import {
  advanceFluencyLap,
  FLUENCY_BREAK_MINUTES,
  getFluencyStep,
  getFluencyTarget,
  isFluencyAssignment,
  isFluencyTopLevelFinish
} from '../../../lib/fluencySession'
import { endsAtTaskCount, getAssignmentTarget } from '../../../lib/assignmentQueue'

const BREAK_PROMPT_COOLDOWN_MS = 8 * 60 * 1000
const NEXT_PROBLEM_MAX_ATTEMPTS = 8
const NOVELTY_ACCEPT_SCORE = 2
const NOVELTY_HISTORY_WINDOW = 8

export function usePracticeCoreActions({
  profile,
  classIdAtAttempt,
  currentProblem,
  answer,
  startTime,
  mode,
  fixedPracticeLevel,
  progressionMode,
  isLevelFocusMode,
  isTableDrill,
  tableQueue,
  sessionAssignment,
  sessionWarmup,
  completedThisSession,
  tableSet,
  pendingBreakSuggestion,
  sessionCount,
  lastBreakPromptAt,
  resetAttentionTracker,
  safeSelectProblem,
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
  setAnsweredTotal,
  setShowBreakSuggestion,
  setPendingBreakSuggestion,
  setBreakDurationMinutes,
  setNcmCompletedSession,
  setNcmRemainingCount,
  setProgressionMilestone,
  setTableQueue,
  setTableMilestone,
  setLastBreakPromptAt,
  setDailyLevelStreakMilestone,
  freeOps = [],
  fluency = null,
  assignmentRun = null,
  persistProfile,
  recordMathPracticeAnswer = () => {}
}) {
  const goToNextProblem = useCallback(() => {
    if (!profile) return

    // Reaching the task count ends the assignment, even if a break was also due.
    if (assignmentRun?.pendingRef.current) {
      assignmentRun.pendingRef.current = false
      setPendingBreakSuggestion(false)
      assignmentRun.finish()
      assignmentRun.setDone(true)
      setCurrentProblem(null)
      setFeedback(null)
      setAnswer('')
      return
    }

    if (pendingBreakSuggestion) {
      const now = Date.now()
      recordTelemetryEvent(profile, 'break_prompt_shown', {
        sessionId: sessionTelemetryRef.current?.sessionId || '',
        afterAnswers: sessionTelemetryRef.current?.answered || sessionCount
      }, now)
      incrementTelemetryDailyMetric(profile, 'break_prompts_shown', 1, now)
      void persistProfile(profile)
      setPendingBreakSuggestion(false)
      setShowBreakSuggestion(true)
      return
    }

    if (fluency && isFluencyAssignment(fluency?.assignment)) {
      fluency.setPraise('')
      if (fluency.topChoicePendingRef.current) {
        fluency.topChoicePendingRef.current = false
        fluency.setTopChoice(true)
        setCurrentProblem(null)
        setFeedback(null)
        setAnswer('')
        return
      }
      if (fluency.countRef.current >= getFluencyTarget(fluency.assignment)) {
        assignmentRun?.finish()
        fluency.setCompleted(true)
        setCurrentProblem(null)
        setFeedback(null)
        setAnswer('')
        return
      }
    }

    if (
      sessionAssignment?.kind === 'ncm'
      && ncmTotalRef.current > 0
      && ncmQueueRef.current.length === 0
    ) {
      assignmentRun?.finish()
      setNcmCompletedSession(true)
      setCurrentProblem(null)
      setFeedback(null)
      setAnswer('')
      return
    }

    if (isTableDrill) {
      // Refill rather than fall through: an empty queue must never hand the
      // pupil back to the adaptive selector, which serves any multiplication.
      const queue = tableQueue.length > 0 ? tableQueue : createTableQueue(tableSet)
      if (queue.length === 0) return
      if (tableQueue.length === 0) setTableQueue(queue)
      const nextProblem = createTableProblem(queue[0])
      setCurrentProblem(nextProblem)
      setAnswer('')
      setFeedback(null)
      resetAttentionTracker()
      setStartTime(Date.now())
      return
    }

    const rules = getSessionRules(
      sessionAssignment,
      mode,
      sessionWarmup,
      completedThisSession,
      tableSet,
      progressionMode,
      fixedPracticeLevel,
      freeOps,
      profile,
      sessionTelemetryRef.current?.sessionId
    )
    if (fluency?.lapRef.current && isFluencyAssignment(fluency?.assignment)) {
      rules.forcedLevel = fluency.lapRef.current.level
    }

    const recentHistory = [
      ...(Array.isArray(profile?.recentProblems) ? profile.recentProblems.slice(-NOVELTY_HISTORY_WINDOW) : []),
      currentProblem
    ].filter(Boolean)
    const currentDescriptor = currentProblem
      ? buildProblemNoveltyDescriptor(currentProblem)
      : null

    let nextProblem = null
    let bestScore = Number.POSITIVE_INFINITY
    let blockedImmediateRepeat = null
    for (let attempt = 0; attempt < NEXT_PROBLEM_MAX_ATTEMPTS; attempt++) {
      const candidate = safeSelectProblem(profile, rules)
      if (!candidate) continue
      if (candidate.metadata?.geometryPilot) { nextProblem = candidate; break }
      // The shuffled fluency rotation must reach every pair; novelty retries would discard required items.
      if (candidate.skill === 'number_bonds' && fluency?.lapRef.current) { nextProblem = candidate; break }

      const noveltyScore = scoreCandidateNovelty(candidate, recentHistory, {
        historyWindow: NOVELTY_HISTORY_WINDOW
      })
      const candidateDescriptor = buildProblemNoveltyDescriptor(candidate)
      const isImmediateExactRepeat = Boolean(
        currentDescriptor?.exactKey
        && candidateDescriptor?.exactKey
        && currentDescriptor.exactKey === candidateDescriptor.exactKey
      )

      if (isImmediateExactRepeat) {
        if (!blockedImmediateRepeat || noveltyScore < blockedImmediateRepeat.score) {
          blockedImmediateRepeat = {
            problem: candidate,
            score: noveltyScore
          }
        }
        continue
      }

      if (noveltyScore < bestScore) {
        bestScore = noveltyScore
        nextProblem = candidate
      }

      if (noveltyScore <= NOVELTY_ACCEPT_SCORE) break
    }
    if (!nextProblem && blockedImmediateRepeat) {
      nextProblem = blockedImmediateRepeat.problem
    }
    if (!nextProblem) return
    setCurrentProblem(nextProblem)
    setAnswer('')
    setFeedback(null)
    resetAttentionTracker()
    setStartTime(Date.now())
  }, [
    profile,
    currentProblem,
    pendingBreakSuggestion,
    setTableQueue,
    sessionAssignment,
    mode,
    sessionWarmup,
    completedThisSession,
    tableSet,
    progressionMode,
    fixedPracticeLevel,
    freeOps,
    fluency,
    assignmentRun,
    isTableDrill,
    tableQueue,
    resetAttentionTracker,
    sessionCount,
    safeSelectProblem,
    sessionTelemetryRef,
    ncmQueueRef,
    ncmTotalRef,
    setPendingBreakSuggestion,
    setShowBreakSuggestion,
    setNcmCompletedSession,
    setCurrentProblem,
    setFeedback,
    setAnswer,
    setStartTime,
    persistProfile
  ])

  const submittedChoiceRef = useRef(null)
  const handleSubmit = useCallback(async () => {
    if (!profile || !currentProblem || answer.trim() === '') return

    const timeSpent = (Date.now() - startTime) / 1000
    const isExpressionAnswer = currentProblem?.answer?.type === 'expression'
    const isFractionAnswer = currentProblem?.answer?.type === 'fraction'
    const normalizedAnswer = answer.trim().replace(/,/g, '.')
    let studentAnswer
    const isChoiceAnswer = currentProblem.answer?.type === 'choice'
    if (isChoiceAnswer) {
      if (submittedChoiceRef.current === currentProblem.id) return
      submittedChoiceRef.current = currentProblem.id
      studentAnswer = answer
    } else if (isExpressionAnswer || isFractionAnswer) {
      studentAnswer = answer.trim()
    } else {
      if (!/^-?(?:\d+|\d*\.\d+)$/.test(normalizedAnswer)) return
      studentAnswer = Number(normalizedAnswer)
      if (!Number.isFinite(studentAnswer)) return
    }

    const interruption = finalizeAttentionSnapshot(attentionRef.current)
    const mixedMode = isMixedTrainingSession(mode, sessionAssignment, isTableDrill)
    const trainingContext = buildTrainingContext({
      sessionId: sessionTelemetryRef.current?.sessionId || '',
      assignment: sessionAssignment,
      mode: isKnownMode(mode) ? mode : '',
      fixedLevel: fixedPracticeLevel,
      isTableDrill,
      tableSet,
      freeOps,
      progressionMode
    })
    const { correct, result, walEntries } = addProblemResult(
      profile,
      currentProblem,
      studentAnswer,
      timeSpent,
      {
        rawAnswer: normalizedAnswer,
        interruption,
        isMixedMode: mixedMode,
        trainingContext,
        classIdAtAttempt
      }
    )
    const isPartial = Boolean(result?.isPartial)

    if (!isChoiceAnswer && !isTableDrill && !isLevelFocusMode && !isPartial) {
      adjustDifficulty(profile, correct, {
        progressionMode,
        timeSpent: result.speedTimeSec,
        problem: currentProblem,
        errorCategory: result.errorCategory
      })
    }

    const progressionDecision = Array.isArray(walEntries)
      ? walEntries.find(entry => entry?.type === 'adaptation_decision')?.payload || null
      : null
    const masteryEvent = Array.isArray(walEntries)
      ? walEntries.find(entry => entry?.type === 'mastery_achieved')?.payload || null
      : null
    const levelMasteredNow = isLevelFocusMode && progressionDecision
      ? getOperationLevelMasteryStatus(profile, mode, fixedPracticeLevel)
      : null
    if (progressionDecision) {
      // Talpar/Dubblor have their own countdown and praise; a full-screen level celebration would break the rhythm.
      if (!(fluency && isFluencyAssignment(fluency?.assignment))) {
        setProgressionMilestone({
          ...progressionDecision,
          attempts: Number(masteryEvent?.window?.attempts || 0),
          correct: Number(masteryEvent?.window?.correct || 0)
        })
      }
      recordTelemetryEvent(profile, 'automatic_progression_decision', {
        sessionId: sessionTelemetryRef.current?.sessionId || '',
        decisionId: progressionDecision.decisionId,
        ruleVersion: progressionDecision.ruleVersion,
        action: progressionDecision.action,
        purpose: progressionDecision.purpose,
        operation: progressionDecision.operation,
        fromLevel: progressionDecision.fromLevel,
        nextLevel: progressionDecision.nextLevel,
        frameId: progressionDecision.frameId
      }, progressionDecision.decidedAt)
      incrementTelemetryDailyMetric(profile, 'automatic_progression_decisions', 1, progressionDecision.decidedAt)
    }

    if (assignmentRun && endsAtTaskCount(sessionAssignment) && !isTableDrill) {
      assignmentRun.answeredRef.current += 1
      if (assignmentRun.answeredRef.current >= getAssignmentTarget(sessionAssignment)) assignmentRun.pendingRef.current = true
    }

    const newCount = sessionCount + 1
    const updatedSessionCorrectness = [...sessionRecentCorrectnessRef.current, correct].slice(-10)
    sessionRecentCorrectnessRef.current = updatedSessionCorrectness
    setSessionCount(newCount)
    setAnsweredTotal(total => total + 1)

    setFeedback({
      correct,
      correctAnswer: result.correctAnswer,
      studentAnswer,
      isPartial,
      partialCode: result.partialCode || '',
      partialDetail: result.partialDetail || '',
      hint: result.hint || ''
    })

    if (sessionAssignment?.kind === 'math_practice') {
      recordMathPracticeAnswer(currentProblem, studentAnswer, correct, timeSpent * 1000)
    }

    const answerTs = Number(result?.timestamp || Date.now())
    if (sessionAssignment?.kind === 'ncm') {
      const solvedSkillTag = String(result?.skillTag || currentProblem?.metadata?.skillTag || '').trim()
      if (solvedSkillTag) {
        markNcmSkillCompleted(profile, sessionAssignment, solvedSkillTag, ncmTotalRef.current)
        if (Array.isArray(ncmQueueRef.current) && ncmQueueRef.current.length > 0) {
          ncmQueueRef.current = ncmQueueRef.current.filter(tag => tag !== solvedSkillTag)
          setNcmRemainingCount(ncmQueueRef.current.length)
        }
      }
    }

	    const sessionMeta = sessionTelemetryRef.current
    if (sessionMeta) {
      sessionMeta.answered += 1
      if (isPartial) {
        sessionMeta.partial = Number(sessionMeta.partial || 0) + 1
      } else if (correct) {
        sessionMeta.correct += 1
      } else {
        sessionMeta.wrong += 1
      }
    }

	    incrementTelemetryDailyMetric(profile, 'practice_answers', 1, answerTs)
    if (isPartial) {
      incrementTelemetryDailyMetric(profile, 'practice_partial', 1, answerTs)
    } else {
      incrementTelemetryDailyMetric(profile, correct ? 'practice_correct' : 'practice_wrong', 1, answerTs)
    }
	    const currentOperation = resolveProblemOperation(currentProblem, { fallback: '' })
	    recordTelemetryEvent(profile, 'practice_answer', {
	      sessionId: sessionMeta?.sessionId || '',
	      correct,
	      partial: isPartial,
	      problemType: currentProblem.template || currentProblem.problemType || '',
	      operation: currentOperation,
      skillTag: result?.skillTag || '',
      errorCategory: result?.errorCategory || '',
      partialCode: result?.partialCode || '',
      speedTimeSec: Number.isFinite(Number(result?.speedTimeSec))
        ? Number(Number(result.speedTimeSec).toFixed(2))
        : null,
	      excludedFromSpeed: Boolean(result?.excludedFromSpeed),
	      progressionMode,
      trainingMode: trainingContext.mode,
      trainingSource: trainingContext.source,
      assignmentId: trainingContext.assignmentId
    }, answerTs)

	    if (levelMasteredNow) {
	      recordTelemetryEvent(profile, 'level_focus_mastered', {
	        sessionId: sessionMeta?.sessionId || '',
	        operation: mode || currentOperation,
        level: fixedPracticeLevel,
        attempts: levelMasteredNow.attempts,
        correct: levelMasteredNow.correct,
        successRate: Number(levelMasteredNow.successRate.toFixed(3))
      }, answerTs)
      const levelsToday = incrementTelemetryDailyMetric(profile, 'level_focus_mastered', 1, answerTs)
      if (shouldTriggerLevelStreakVideo(profile, levelsToday)) {
        markLevelStreakVideoShown(profile)
        setDailyLevelStreakMilestone({ count: levelsToday })
      }
    }

    const pilotEvents = []
    if (isTableDrill) {
      const currentItem = tableQueue[0]
      const nextQueue = tableQueue.slice(1)
      if (!correct && currentItem) {
        nextQueue.push(currentItem)
      }
      setTableQueue(nextQueue)
      if (correct && currentItem) {
        const sameTableLeft = nextQueue.some(item => item.table === currentItem.table)
        if (!sameTableLeft) {
          const completionCountToday = recordTableCompletion(profile, currentItem.table)
          if (profile.studentId) {
            const timestamp = profile.tableDrill?.completions?.at(-1)?.timestamp
            pilotEvents.push(createWalEntry('table_completed', profile.studentId, { table: currentItem.table, timestamp }))
          }
          const remainingTables = Array.from(new Set(nextQueue.map(item => item.table)))
          if (remainingTables.length === 0 && sessionAssignment?.kind === 'table') assignmentRun?.finish()
          const allTablesBoss = shouldTriggerAllTablesBoss(profile)
          const twoToNineBoss = !allTablesBoss && shouldTriggerDailyBoss(profile, [2, 3, 4, 5, 6, 7, 8, 9])
          if (allTablesBoss) markAllTablesBossShown(profile)
          else if (twoToNineBoss) markDailyBossShown(profile)
          setTableMilestone({
            table: currentItem.table,
            remainingTablesCount: remainingTables.length,
            completionCountToday,
            masteredAllTablesToday: allTablesBoss,
            masteredTwoToNineToday: twoToNineBoss,
            boss: completionCountToday >= 3,
            finalizeAfter: remainingTables.length === 0,
            finalCelebration: remainingTables.length === 0
          })
        }
      }
    } else if (fluency && isFluencyAssignment(fluency?.assignment)) {
      const answered = fluency.countRef.current + 1
      fluency.countRef.current = answered
      fluency.setAnswered(answered)
      fluency.lapRef.current = advanceFluencyLap(fluency.lapRef.current, correct && !isPartial, fluency.assignment, currentProblem, result?.excludedFromSpeed || result?.interruptionSuspected ? null : result.speedTimeSec)
      const step = getFluencyStep(answered, getFluencyTarget(fluency.assignment))
      if (!fluency.topPromptedRef.current && isFluencyTopLevelFinish(currentProblem, correct && !isPartial, fluency.assignment, fluency.lapRef.current)) {
        // The choice offers its own pause games, so it replaces this answer's break or praise.
        fluency.topPromptedRef.current = true
        fluency.topChoicePendingRef.current = true
        recordTelemetryEvent(profile, 'fluency_top_level_reached', {
          sessionId: sessionMeta?.sessionId || '',
          level: Number(currentProblem.level),
          answered
        }, answerTs)
      } else if (step.kind === 'break') {
        setPendingBreakSuggestion(true)
        setBreakDurationMinutes(FLUENCY_BREAK_MINUTES)
      } else if (step.kind === 'praise') {
        fluency.setPraise(step.message)
      }
    } else {
      const breakPolicy = getBreakPolicy(currentProblem, isTableDrill)
      const shouldPromptBreak = breakPolicy.enabled && shouldSuggestBreak(
        profile,
        newCount,
        updatedSessionCorrectness,
        {
          questionThreshold: breakPolicy.questionThreshold,
          recentWindow: breakPolicy.recentWindow,
          errorThreshold: breakPolicy.errorThreshold
        }
      )

      if (
        shouldPromptBreak
        && (lastBreakPromptAt === 0 || Date.now() - lastBreakPromptAt >= BREAK_PROMPT_COOLDOWN_MS)
      ) {
        recordTelemetryEvent(profile, 'break_prompt_queued', {
          sessionId: sessionMeta?.sessionId || '',
          answered: newCount,
          recentCorrect: updatedSessionCorrectness.filter(Boolean).length,
          recentTotal: updatedSessionCorrectness.length
        }, answerTs)
        setPendingBreakSuggestion(true)
        setBreakDurationMinutes(breakPolicy.recommendedBreakMinutes)
        setLastBreakPromptAt(Date.now())
      }
    }

    // Pupil results go to the encrypted vault before the network sync.
    if (Array.isArray(walEntries) && profile.studentId) {
      for (const we of walEntries) {
        pilotEvents.push(createWalEntry(we.type, profile.studentId, we.payload))
      }
    }

    const shouldForceSync = Boolean(progressionDecision) || isTableDrill
    const runtime = getPilotStudentRuntime()
    for (const event of pilotEvents) {
      await runtime.persistEvent(profile, event)
    }
    if (pilotEvents.length === 0) await persistProfile(profile, shouldForceSync ? { forceSync: true } : undefined)
  }, [
    profile,
    classIdAtAttempt,
    currentProblem,
    answer,
    startTime,
    isLevelFocusMode,
    mode,
    fixedPracticeLevel,
    attentionRef,
    sessionAssignment,
    isTableDrill,
    progressionMode,
    tableSet,
    freeOps,
    fluency,
    assignmentRun,
    sessionCount,
    sessionRecentCorrectnessRef,
    sessionTelemetryRef,
    ncmQueueRef,
    ncmTotalRef,
    tableQueue,
    lastBreakPromptAt,
    setProgressionMilestone,
    setSessionCount,
    setAnsweredTotal,
    setFeedback,
    setNcmRemainingCount,
    setTableQueue,
    setTableMilestone,
    setPendingBreakSuggestion,
    setBreakDurationMinutes,
    setLastBreakPromptAt,
    setDailyLevelStreakMilestone,
    persistProfile
  ])

  return {
    goToNextProblem,
    handleSubmit
  }
}
