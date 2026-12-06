import { slipExclusionKey } from './slipExclusionKey.js'

export const PRACTICE_SLIP_CHANGED = 'teacher-practice-slip-changed'

// Mark the teacher view only. Keep the original result, history and mastery intact.
export function withTeacherPracticeSlips(profile, keys) {
  if (!profile || !Array.isArray(keys) || keys.length === 0) return profile
  const hidden = new Set(keys)
  const mark = rows => Array.isArray(rows) ? rows.map(problem => {
    const key = slipExclusionKey({ source: 'practice', reference: { observationId: problem?.observationId } })
    return problem?.correct === false && hidden.has(key) ? { ...problem, teacherHiddenSlip: true } : problem
  }) : rows
  return { ...profile, problemLog: mark(profile.problemLog), recentProblems: mark(profile.recentProblems) }
}
