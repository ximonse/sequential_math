import { decodeGeometrySelection, encodeGeometrySelection, geometryQuestionById } from './questions.js'
import { pilotQuestions as q } from './pilotQuestions.js'

export const geometryPilotGoals = {
  circle: {
    label: 'Cirkel',
    goal: 'Jag kan hitta cirklar även när storlek, färg och plats ändras.',
    shown: 'Du har hittat cirklar i olika storlekar bland figurer med hörn.',
    deepen: 'Jämför med en ellips',
    base: [q.circleStart, q.circleSize, q.circleMix],
    deeper: [q.circleDistance, q.circleSort],
    recovery: q.circleRecovery,
    later: q.circleLater
  },
  square: {
    label: 'Kvadrat',
    goal: 'Jag kan hitta kvadrater även när de är olika stora eller vridna.',
    shown: 'Du har hittat upprätta och vridna kvadrater i olika storlekar.',
    deepen: 'Jämför fyrhörningar',
    base: [q.squareStart, q.squareRotation, q.squareMix],
    deeper: [q.squareSides, q.squareAngles, q.squareSort, geometryQuestionById['rectangle-contrast-square']],
    recovery: q.squareRecovery,
    later: q.squareLater
  }
}

export const geometryPilotAssignments = {
  'basics-v1': {
    label: 'Plana figurer – grunder',
    tasks: [q.circleStart, q.squareStart, q.circleSize, q.squareRotation, q.circleMix, q.squareMix]
  },
  'circle-v1': { label: 'Cirkel – grundmål', tasks: geometryPilotGoals.circle.base },
  'square-v1': { label: 'Kvadrat – grundmål', tasks: geometryPilotGoals.square.base },
  'square-review-v1': { label: 'Vridna kvadrater – riktad uppföljning', tasks: [q.squareReview] }
}

const goalTasks = Object.values(geometryPilotGoals).flatMap(goal => [...goal.base, ...goal.deeper, goal.recovery, goal.later])
const pilotIds = new Set([...goalTasks.map(task => task.taskId), q.squareReview.taskId])
export const isPilotTask = id => typeof id === 'string' && id.startsWith('vt-') && pilotIds.has(id)
export const isGeometryPilotScope = id => id === 'basics' || Object.hasOwn(geometryPilotGoals, id)
export const getGeometryPilotGoal = id => Object.hasOwn(geometryPilotGoals, id) ? geometryPilotGoals[id] : null
export const getGeometryPilotAssignment = id => Object.hasOwn(geometryPilotAssignments, id) ? geometryPilotAssignments[id] : null

export function geometryPilotAssignmentInput(id, speechMode) {
  const pilot = getGeometryPilotAssignment(id)
  return pilot && { geometryPilot: id, title: pilot.label, problemTypes: ['geometry_plane'],
    minLevel: 1, maxLevel: 1, targetCount: pilot.tasks.length, speechMode }
}

export function geometryPilotAnswers(histories, classIds = []) {
  const seen = new Set()
  return histories.flatMap(history => history || []).filter(answer => {
    if (answer?.domain !== 'geometry' || answer.skill !== 'geometry_plane'
      || !answer.observationId || seen.has(answer.observationId)
      || !Number.isFinite(answer.timestamp) || answer.timestamp <= 0
      || !['practice_only', undefined].includes(answer.evidenceClass)
      || (classIds.length && !classIds.includes(answer.classIdAtAttempt))) return false
    const values = answer.values
    const task = geometryQuestionById[values?.geometryTaskId]
    if (!task || task.skill !== answer.skill || task.taskVersion !== values.geometryVersion
      || task.concept !== values.geometryConcept || !Array.isArray(values.optionOrder)
      || encodeGeometrySelection(values.optionOrder) !== encodeGeometrySelection(task.options.map(option => option.id))) return false
    const selected = decodeGeometrySelection(answer.studentAnswer)
    if (!selected.length || selected.some(id => !values.optionOrder.includes(id))
      || typeof answer.correct !== 'boolean') return false
    seen.add(answer.observationId)
    return true
  }).sort((a, b) => a.timestamp - b.timestamp)
}

const taskId = answer => answer.values.geometryTaskId

export function summarizePilotGoal(id, answers, frameId = '') {
  const goal = getGeometryPilotGoal(id)
  const attempts = new Map()
  for (const answer of answers) {
    if (!attempts.has(taskId(answer))) attempts.set(taskId(answer), answer)
  }
  const first = task => attempts.get(task.taskId)
  const [intro, ...checks] = goal.base
  const originals = checks.map(first).filter(answer => answer?.correct)
  const review = first(goal.later)
  const completed = originals.length === 2
  const recovery = first(goal.recovery)
  const recoveryChecks = [...originals, recovery, review].filter(answer => answer?.correct)
    .sort((left, right) => left.timestamp - right.timestamp)
  const cleared = recoveryChecks.length >= 2
  const lastBaseCheck = first(checks[1])
  const recoveryDue = Boolean(lastBaseCheck && !cleared && !recovery)
  const reviewAnchor = completed ? lastBaseCheck : recovery || lastBaseCheck
  const missingBase = goal.base.find(task => !first(task))
  const missingDeeper = goal.deeper.find(task => !first(task))
  const reviewDue = Boolean(reviewAnchor && !review && (!cleared || first(goal.deeper[0]))
    && !recoveryDue && frameId !== reviewAnchor.trainingContext?.frameId)
  const retryBank = cleared ? goal.deeper : checks
  const latest = answers.findLast(answer => retryBank.some(task => task.taskId === taskId(answer)))
  const retry = retryBank[(retryBank.findIndex(task => task.taskId === latest?.values.geometryTaskId) + 1) % retryBank.length]
  const next = missingBase || (recoveryDue ? goal.recovery : null) || (reviewDue ? goal.later : missingDeeper) || retry || intro
  return {
    id, label: goal.label, goal: goal.goal, shown: goal.shown, next, cleared,
    started: goal.base.some(first), reviewed: Boolean(review?.correct && recoveryChecks.indexOf(review) >= 2),
    reviewWrong: Boolean(review && !review.correct),
    nextLabel: next === goal.later || next === goal.recovery ? 'Prova ett nytt exempel' : goal.deeper.includes(next) ? goal.deepen : ''
  }
}

export function selectPilotTask({ goalId, assignmentId, assignmentKey, answers, frameId, since = 0 }) {
  const assignment = getGeometryPilotAssignment(assignmentKey)
  if (assignment) {
    const done = new Set(answers.filter(answer => answer.trainingContext?.assignmentId === assignmentId && answer.timestamp > since).map(taskId))
    return assignment.tasks.find(task => !done.has(task.taskId)) || assignment.tasks.at(-1)
  }
  if (goalId === 'basics') {
    const fresh = Object.keys(geometryPilotGoals).map(id => summarizePilotGoal(id, answers, frameId)).find(goal => !goal.started)
    if (fresh) return fresh.next
    const latest = answers.findLast(answer => Boolean(getGeometryPilotGoal(answer.values.geometryConcept)) && isPilotTask(taskId(answer)))
    return summarizePilotGoal(latest?.values.geometryConcept || 'circle', answers, frameId).next
  }
  return getGeometryPilotGoal(goalId) ? summarizePilotGoal(goalId, answers, frameId).next : null
}

export function summarizeGeometryPilot(profile) {
  const answers = geometryPilotAnswers([profile?.problemLog, profile?.recentProblems])
  const last = answers.findLast(answer => isPilotTask(taskId(answer)) && !answer.trainingContext?.assignmentId)
  const goals = Object.keys(geometryPilotGoals).map(id => summarizePilotGoal(id, answers))
  return { goals, nextGoal: last?.values.geometryConcept || 'basics' }
}
