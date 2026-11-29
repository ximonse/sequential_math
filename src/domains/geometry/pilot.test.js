import { describe, it, expect } from 'vitest'
import { selectNextProblemForProfile } from '../../engine/adaptiveEngine.js'
import { addProblemResult, createStudentProfile } from '../../lib/studentProfile.js'
import { decodeAssignmentPayload, encodeAssignmentPayload } from '../../lib/assignments.js'
import { buildTrainingContext } from '../../lib/trainingContext.js'
import { encodeGeometrySelection, geometryQuestionById } from './questions.js'
import { geometryPilotAnswers, geometryPilotAssignmentInput, selectPilotTask, summarizeGeometryPilot } from './pilot.js'

const rules = geometryPilot => ({ allowedTypes: ['geometry_plane'], geometryPilot })

function submit(profile, scope, correct = true) {
  const problem = selectNextProblemForProfile(profile, rules(scope))
  const ids = correct ? problem.choiceTask.correctOptionIds : problem.choiceTask.correctOptionIds.slice(0, 1)
  const { result } = addProblemResult(profile, problem, encodeGeometrySelection(ids), 90, {
    trainingContext: buildTrainingContext({ sessionId: scope.frameId, mode: 'geometry_plane' })
  })
  return result
}

describe('geometry concept pilot', () => {
  it('shows two distinct full first answers as clear, even with long answer times, and offers a later example', () => {
    const profile = createStudentProfile('VT', 'Pilot')
    const scope = { goalId: 'square', frameId: 'first' }
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-start')
    // The two contrasts come before the goal generalises position and size.
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-sides')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-angles')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-rotation')
    expect(summarizeGeometryPilot(profile).goals[1].cleared).toBe(false)
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-size')
    expect(summarizeGeometryPilot(profile).goals[1]).toMatchObject({ cleared: true, reviewed: false })
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-square-sort')
    expect(submit(profile, { ...scope, frameId: 'later' }).values.geometryTaskId).toBe('vt-square-later')
    expect(summarizeGeometryPilot(profile).goals[1]).toMatchObject({ cleared: true, reviewed: true })
    expect(summarizeGeometryPilot(JSON.parse(JSON.stringify(profile))).goals[1].reviewed).toBe(true)
  })

  it('does not award a partial answer, a sync copy, or a corrected repeat', () => {
    const profile = createStudentProfile('VT', 'Pilot')
    const scope = { goalId: 'circle', frameId: 'first' }
    submit(profile, scope)
    submit(profile, scope)
    const partial = submit(profile, scope, false)
    expect(partial.correct).toBe(false)
    profile.problemLog.push({ ...partial, observationId: 'repeated', timestamp: partial.timestamp + 10,
      correct: true, studentAnswer: encodeGeometrySelection(['vt-circle-small', 'vt-circle-large']) })
    expect(geometryPilotAnswers([profile.problemLog, profile.recentProblems])).toHaveLength(4)
    expect(summarizeGeometryPilot(profile).goals[0].cleared).toBe(false)
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-circle-recovery')
    expect(summarizeGeometryPilot(profile).goals[0].cleared).toBe(true)
  })

  it('clears the rectangle on right angles, with side length and position as the generalisations', () => {
    const profile = createStudentProfile('VT', 'Pilot')
    const scope = { goalId: 'rectangle', frameId: 'first' }
    const goal = () => summarizeGeometryPilot(profile).goals.find(item => item.id === 'rectangle')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rectangle-start')
    // The contrast against a parallelogram with the same side lengths comes first.
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rectangle-angles')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rectangle-sides')
    expect(goal().cleared).toBe(false)
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rectangle-rotation')
    expect(goal()).toMatchObject({ cleared: true, reviewed: false })
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rectangle-sort')
    expect(submit(profile, { ...scope, frameId: 'later' }).values.geometryTaskId).toBe('vt-rectangle-later')
    expect(goal().reviewed).toBe(true)
  })

  it('counts the square as a rectangle and keeps the parallelogram out', () => {
    const [sides, rotation] = ['rectangle-sides', 'rectangle-rotation']
      .map(id => geometryQuestionById['vt-' + id])
    // Side length is irrelevant for a rectangle, so the square belongs.
    expect(sides.correctOptionIds).toContain('vt-square-upright')
    expect(sides.correctOptionIds).not.toContain('vt-parallelogram-matched')
    expect(sides.correctOptionIds).not.toContain('vt-rhombus-upright')
    // Position is irrelevant too.
    expect(rotation.correctOptionIds).toContain('rectangle-rotated')
    expect(rotation.correctOptionIds).not.toContain('parallelogram-rotated')
  })

  it('clears the rhombus on equal sides, the mirror image of the rectangle', () => {
    const profile = createStudentProfile('VT', 'Pilot')
    const scope = { goalId: 'rhombus', frameId: 'first' }
    const goal = () => summarizeGeometryPilot(profile).goals.find(item => item.id === 'rhombus')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rhombus-start')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rhombus-sides')
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rhombus-angles')
    expect(goal().cleared).toBe(false)
    expect(submit(profile, scope).values.geometryTaskId).toBe('vt-rhombus-rotation')
    expect(goal()).toMatchObject({ cleared: true, reviewed: false })
  })

  it('separates the two quadrilateral goals by which aspect is irrelevant', () => {
    const by = id => geometryQuestionById['vt-' + id]
    // The same parallelogram carries both contrasts, from opposite sides.
    expect(by('rectangle-angles').options.map(o => o.id)).toContain('vt-parallelogram-matched')
    expect(by('rhombus-sides').options.map(o => o.id)).toContain('vt-parallelogram-matched')
    // The square belongs to both, for different reasons.
    expect(by('rectangle-sides').correctOptionIds).toContain('vt-square-upright')
    expect(by('rhombus-angles').correctOptionIds).toContain('vt-square-upright')
    // The rectangle is not a rhombus and the rhombus is not a rectangle.
    expect(by('rhombus-angles').correctOptionIds).not.toContain('vt-rectangle-wide')
    expect(by('rectangle-sides').correctOptionIds).not.toContain('vt-rhombus-upright')
  })

  it('keeps the chosen assignment version and a fixed question order across resume and reactivation', () => {
    const assignment = { id: 'pilot-assignment', createdAt: 1, ...geometryPilotAssignmentInput('basics-v1', 'off') }
    const decoded = decodeAssignmentPayload(encodeAssignmentPayload(assignment))
    expect(decoded).toMatchObject({ geometryPilot: 'basics-v1', targetCount: 6, speechMode: 'off' })
    const scope = { assignmentKey: decoded.geometryPilot, assignmentId: decoded.id }
    const answered = { values: { geometryTaskId: 'vt-circle-start' }, trainingContext: { assignmentId: decoded.id }, timestamp: 12 }
    expect(selectPilotTask({ ...scope, answers: [answered] }).taskId).toBe('vt-square-start')
    expect(selectPilotTask({ ...scope, answers: [answered], since: 12 }).taskId).toBe('vt-circle-start')
    expect(selectPilotTask({ ...scope, answers: [{ ...answered, trainingContext: { assignmentId: 'other' } }] }).taskId).toBe('vt-circle-start')
  })
})
