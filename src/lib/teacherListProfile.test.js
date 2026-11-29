import { describe, expect, it } from 'vitest'
import { toTeacherListProfile } from './teacherListProfile'

describe('toTeacherListProfile', () => {
  it('projects only completion timestamps from pilot assignments', () => {
    const result = toTeacherListProfile({ assignmentProgress: {
      'assignment:vt': { geometryPilot: 'square-v1', completedAt: 500, assignmentTitle: 'Title' },
      'assignment:other': { completedAt: 550 },
      'assignment:incomplete': { geometryPilot: 'circle-v1' }
    } })
    expect(result.assignmentProgress).toEqual({ 'assignment:vt': { completedAt: 500 } })
  })
  it('uses the pseudonymous login alias in teacher-facing lists', () => {
    const profile = {
      studentId: 'PUPIL-1',
      name: 'Alex Andersson',
      displayAlias: 'Blå Räv Bok',
      recentProblems: [],
      stats: {},
      masteryFacts: { facts: [], revokedIds: [] }
    }

    expect(toTeacherListProfile(profile)).toMatchObject({
      name: 'Blå Räv Bok',
      displayAlias: 'Blå Räv Bok'
    })
  })
})
