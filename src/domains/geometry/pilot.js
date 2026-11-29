import { decodeGeometrySelection, encodeGeometrySelection, geometryQuestionById } from './questions.js'
import { pilotQuestions as q } from './pilotQuestions.js'

export const geometryPilotGoals = {
  circle: {
    label: 'Cirkel',
    goal: 'Jag kan hitta cirklar även när de är olika stora, och skilja dem från ellipser.',
    shown: 'Du har hittat cirklar i olika storlekar och skilt dem från ellipser.',
    deepen: 'Sortera blandade figurer',
    base: [q.circleStart, q.circleDistance, q.circleSize],
    deeper: [q.circleSort],
    recovery: q.circleRecovery,
    later: q.circleLater
  },
  square: {
    label: 'Kvadrat',
    goal: 'Jag kan hitta kvadrater på lika långa sidor och räta hörn, hur stora och vridna de än är.',
    shown: 'Du har skilt kvadraten från rektangel och romb, och hittat den upprätt och vriden.',
    deepen: 'Jämför fyrhörningar',
    base: [q.squareStart, q.squareSides, q.squareAngles, q.squareRotation, q.squareSize],
    deeper: [q.squareSort, geometryQuestionById['rectangle-contrast-square']],
    recovery: q.squareRecovery,
    later: q.squareLater
  },
  rectangle: {
    label: 'Rektangel',
    goal: 'Jag kan hitta rektanglar på fyra räta hörn, hur långa sidorna än är och hur den än ligger.',
    shown: 'Du har skilt rektangeln från parallellogrammet och sett att kvadraten också är en rektangel.',
    deepen: 'Sortera fyrhörningar',
    base: [q.rectangleStart, q.rectangleAngles, q.rectangleSides, q.rectangleRotation],
    deeper: [q.rectangleSort],
    recovery: q.rectangleRecovery,
    later: q.rectangleLater
  },
  rhombus: {
    label: 'Romb',
    goal: 'Jag kan hitta romber på fyra lika långa sidor, vilka vinklar den än har och hur den än ligger.',
    shown: 'Du har skilt romben från parallellogrammet och sett att kvadraten också är en romb.',
    deepen: 'Sortera fyrhörningar',
    base: [q.rhombusStart, q.rhombusSides, q.rhombusAngles, q.rhombusRotation],
    deeper: [q.rhombusSort],
    recovery: q.rhombusRecovery,
    later: q.rhombusLater
  }
}

export const geometryPilotAssignments = {
  'basics-v1': {
    label: 'Plana figurer – grunder',
    tasks: [q.circleStart, q.squareStart, q.circleDistance, q.squareSides, q.squareAngles, q.circleSize]
  },
  'circle-v1': { label: 'Cirkel – grundmål', tasks: geometryPilotGoals.circle.base },
  'square-v1': { label: 'Kvadrat – grundmål', tasks: geometryPilotGoals.square.base },
  'square-review-v1': { label: 'Vridna kvadrater – riktad uppföljning', tasks: [q.squareReview] },
  'rectangle-v1': { label: 'Rektangel – grundmål', tasks: geometryPilotGoals.rectangle.base },
  'rhombus-v1': { label: 'Romb – grundmål', tasks: geometryPilotGoals.rhombus.base }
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
  // The two last base questions carry the clear signal. The contrasts before them
  // have to be met first, so an irrelevant trait is never generalised too early.
  const intro = goal.base[0]
  const checks = goal.base.slice(-2)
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
