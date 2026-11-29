import { OPERATION_LABELS } from './operations'

const MODE_TITLES = { adaptive: 'anpassad nivå', staircase: 'från lätt till svår', fixed: 'nivå' }

// Simon 2026-11-09: choose the kind of question, how many, and how the level is
// set: adapted to each pupil's training, easiest first then harder, or one fixed
// level. Simon 2026-11-29: several kinds may be combined in the same assignment,
// so a teacher no longer has to pick between "only addition" and an unspecified
// "Kombination". A single `operation` is still accepted for older callers.
export function builderAssignment({ operation, operations, count, mode, from, to, level }) {
  const picked = (Array.isArray(operations) ? operations : [operation]).filter(Boolean)
  const targetCount = Math.max(1, Math.min(200, Math.floor(Number(count) || 0)))
  const range = mode === 'adaptive' ? [1, 12] : mode === 'fixed' ? [level, level] : [Math.min(from, to), Math.max(from, to)]
  const detail = mode === 'fixed' ? `nivå ${level}` : mode === 'staircase' ? `${MODE_TITLES.staircase}, nivå ${range[0]}–${range[1]}` : MODE_TITLES.adaptive
  const name = picked.map(id => OPERATION_LABELS[id] || id).join(' + ')
  return { kind: 'standard', problemTypes: picked, minLevel: range[0], maxLevel: range[1], targetCount,
    ...(mode === 'staircase' ? { levelMode: 'staircase' } : {}),
    title: `${name} · ${targetCount} uppgifter · ${detail}` }
}

