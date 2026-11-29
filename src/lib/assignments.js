import { getConceptDeck } from './conceptPractice.js'
import { mergeWorkspaceItems, saveTeacherWorkspacePatch } from './teacherWorkspaceSync.js'
import { geometryGroups, isGeometrySkill } from '../domains/geometry/groups.js'
import { geometryPilotAssignmentInput } from '../domains/geometry/pilot.js'
import { resolvePracticeSpeechMode } from './practiceSpeech.js'
const ASSIGNMENTS_KEY = 'mathapp_assignments'
const ASSIGNMENT_PAYLOAD_VERSION = 1
const KNOWN_OPERATION_TYPES = new Set([
  'addition', 'subtraction', 'multiplication', 'division',
  'algebra_evaluate', 'algebra_simplify',
  'arithmetic_expressions', 'fractions', 'percentage',
  'number_bonds', 'doubles', ...Object.keys(geometryGroups)
])

let assignmentsCache = []
let activeAssignmentIdCache = ''

function readLegacyAssignments() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.map(item => normalizeAssignment(item)).filter(Boolean) : []
  } catch {
    return []
  }
}

function readAssignments() {
  return assignmentsCache.map(item => ({ ...item }))
}

function writeAssignments(assignments, { sync = true } = {}) {
  assignmentsCache = Array.isArray(assignments) ? assignments.map(item => ({ ...item })) : []
  if (sync) void saveTeacherWorkspacePatch({ assignments: assignmentsCache })
}

function makeAssignmentId() {
  return 'asg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
}

export function createAssignment(input) {
  const assignment = normalizeAssignment({ ...(input || {}), id: makeAssignmentId(), createdAt: Date.now() }, { requireId: true })
  if (!assignment) return null
  const assignments = readAssignments()
  assignments.unshift(assignment)
  writeAssignments(assignments)
  return assignment
}

export function getAssignments() {
  return readAssignments()
}

export function getAssignmentById(id) {
  if (!id) return null
  return readAssignments().find(assignment => String(assignment.id) === String(id)) || null
}

export function setActiveAssignment(assignmentId) {
  activeAssignmentIdCache = String(assignmentId || '').trim()
  void saveTeacherWorkspacePatch({ activeAssignmentId: activeAssignmentIdCache })
}

export function clearActiveAssignment() {
  activeAssignmentIdCache = ''
  void saveTeacherWorkspacePatch({ activeAssignmentId: '' })
}

export function getActiveAssignment() {
  return getAssignmentById(activeAssignmentIdCache)
}

export function deleteAssignment(assignmentId) {
  if (!assignmentId) return
  writeAssignments(readAssignments().filter(assignment => assignment.id !== assignmentId))
  if (activeAssignmentIdCache === assignmentId) clearActiveAssignment()
}

export function clearAllAssignments() {
  writeAssignments([])
  clearActiveAssignment()
}

export function hydrateAssignmentsFromServer(workspace) {
  const serverAssignments = Object.hasOwn(workspace || {}, 'assignments') ? workspace.assignments : []
  const assignments = mergeWorkspaceItems(readLegacyAssignments(), serverAssignments)
  writeAssignments(assignments, { sync: false })
  const requestedActiveId = String(workspace?.activeAssignmentId || '').trim()
  activeAssignmentIdCache = assignments.some(item => item.id === requestedActiveId) ? requestedActiveId : ''
  // A legacy browser copy is imported once and is never written again.
  void saveTeacherWorkspacePatch({ assignments, activeAssignmentId: activeAssignmentIdCache })
  return assignments
}
export function buildAssignmentLink(assignmentId, assignmentPayload = null, classLoginToken = '') {
  const normalizedId = String(assignmentId || '').trim()
  const normalizedClassToken = String(classLoginToken || '').trim()
  if (!normalizedId || !normalizedClassToken) return ''

  const resolved = normalizeAssignment(
    assignmentPayload && typeof assignmentPayload === 'object'
      ? assignmentPayload
      : getAssignmentById(normalizedId),
    { requireId: true }
  )
  const params = new URLSearchParams()
  params.set('class', normalizedClassToken)
  params.set('assignment', normalizedId)

  const encoded = encodeAssignmentPayload(resolved)
  if (encoded) params.set('assignment_payload', encoded)

  return `${window.location.origin}/?${params.toString()}`
}

export function encodeAssignmentPayload(assignment) {
  const normalized = normalizeAssignment(assignment, { requireId: true })
  if (!normalized) return ''

  const payload = {
    v: ASSIGNMENT_PAYLOAD_VERSION,
    id: normalized.id,
    kind: normalized.kind,
    title: normalized.title,
    problemTypes: normalized.problemTypes,
    minLevel: normalized.minLevel,
    maxLevel: normalized.maxLevel,
    targetCount: normalized.targetCount,
    ncmCodes: normalized.ncmCodes,
    ncmAbilityTags: normalized.ncmAbilityTags,
    createdAt: normalized.createdAt
  }

  if (normalized.breakGames) payload.breakGames = true
  if (normalized.workspaces) payload.workspaces = normalized.workspaces
  if (normalized.levelMode) payload.levelMode = normalized.levelMode

  if (normalized.kind === 'math_practice') {
    payload.operations = normalized.operations
    payload.numberRange = normalized.numberRange
    payload.settings = normalized.settings
  }

  if (normalized.kind === 'table') payload.tables = normalized.tables
  if (normalized.kind === 'focus') payload.focusMode = normalized.focusMode
  if (normalized.kind === 'concept') payload.conceptDeckId = normalized.conceptDeckId
  if (normalized.geometryPilot) payload.geometryPilot = normalized.geometryPilot
  if (normalized.speechMode) payload.speechMode = normalized.speechMode

  return toBase64Url(JSON.stringify(payload))
}

export function decodeAssignmentPayload(encoded) {
  if (!encoded) return null
  try {
    const json = fromBase64Url(String(encoded))
    const parsed = JSON.parse(json)
    if (!parsed || typeof parsed !== 'object') return null
    const normalized = normalizeAssignment(parsed, { requireId: true })
    if (!normalized) return null
    return normalized
  } catch {
    return null
  }
}

// Pause games are opt-in per assignment; without the flag a break is plain rest.
function normalizeAssignment(input, options = {}) {
  const normalized = normalizeAssignmentCore(input, options)
  if (!normalized) return null
  const workspaces = input.workspaces && typeof input.workspaces === 'object'
    ? { notebook: input.workspaces.notebook === true, drawing: input.workspaces.drawing === true }
    : undefined
  // Standard assignments adapt to each pupil within the range unless the teacher
  // chose "från lätt till svår" (staircase).
  const levelMode = normalized.kind === 'standard' && input.levelMode === 'staircase' ? 'staircase' : undefined
  return { ...normalized, breakGames: input.breakGames === true, ...(workspaces ? { workspaces } : {}), ...(levelMode ? { levelMode } : {}) }
}

function normalizeAssignmentCore(input, options = {}) {
  if (!input || typeof input !== 'object') return null

  const id = String(input.id || '').trim()
  if (options.requireId && !id) return null

  const kindRaw = String(input.kind || 'standard').trim()
  const kind = ['ncm', 'math_practice', 'subitizing', 'table', 'focus', 'concept'].includes(kindRaw) ? kindRaw : 'standard'
  const tables = kind === 'table' ? normalizeTables(input.tables) : []
  const focusMode = kind === 'focus' ? normalizeFocusMode(input.focusMode) : ''
  if (kind === 'table' && tables.length === 0) return null
  const title = String(input.title || '').trim() || (
    kind === 'ncm' ? 'NCM-uppdrag' :
    kind === 'math_practice' ? 'Matematikövning' :
    kind === 'subitizing' ? 'Talbild' :
    kind === 'table' ? `${tables.length === 1 ? 'Tabell' : 'Tabellerna'} ${tables.join(', ')}` :
    kind === 'focus' ? `Fokusövning: ${FOCUS_MODE_LABELS[focusMode]}` :
    'Uppdrag'
  )
  const targetCount = normalizePositiveInt(input.targetCount, kind === 'ncm' ? 10 : 30)
  const createdAt = Number(input.createdAt || 0) > 0 ? Number(input.createdAt) : Date.now()

  if (kind === 'concept') {
    const deck = getConceptDeck(input.conceptDeckId)
    if (!deck) return null
    return { id, kind, title: `Begrepp · ${deck.title}`, targetCount: deck.exercises.length, conceptDeckId: deck.id,
      speechMode: resolvePracticeSpeechMode(input),
      createdAt, problemTypes: [], minLevel: 1, maxLevel: 1, ncmCodes: [], ncmAbilityTags: [] }
  }

  if (kind === 'ncm') {
    const ncmCodes = normalizeCodeList(input.ncmCodes)
    const ncmAbilityTags = normalizeTagList(input.ncmAbilityTags)
    return {
      id,
      kind,
      title,
      problemTypes: [],
      minLevel: 1,
      maxLevel: 12,
      targetCount,
      createdAt,
      ncmCodes,
      ncmAbilityTags
    }
  }

  if (kind === 'math_practice') {
    return normalizeMathPracticeAssignment(input, { id, title, targetCount, createdAt })
  }

  if (kind === 'table' || kind === 'focus') {
    return {
      id,
      kind,
      title,
      targetCount,
      createdAt,
      problemTypes: kind === 'table' ? ['multiplication'] : [],
      minLevel: 1,
      maxLevel: 12,
      ncmCodes: [],
      ncmAbilityTags: [],
      ...(kind === 'table' ? { tables } : { focusMode })
    }
  }

  if (kind === 'subitizing') {
    return {
      id,
      kind: 'subitizing',
      title,
      targetCount,
      createdAt,
      problemTypes: [],
      minLevel: 1,
      maxLevel: 12,
      ncmCodes: [],
      ncmAbilityTags: []
    }
  }

  const pilot = input.geometryPilot ? geometryPilotAssignmentInput(input.geometryPilot, resolvePracticeSpeechMode(input)) : null
  if (input.geometryPilot && !pilot) return null
  if (pilot) return { id, kind: 'standard', createdAt, ncmCodes: [], ncmAbilityTags: [], ...pilot }

  const problemTypes = normalizeProblemTypes(input.problemTypes)
  const minLevel = clampLevel(Number(input.minLevel || 1))
  const maxLevel = Math.max(minLevel, clampLevel(Number(input.maxLevel || 12)))

  return {
    id,
    kind: 'standard',
    title,
    problemTypes,
    ...(problemTypes.some(isGeometrySkill) ? { speechMode: resolvePracticeSpeechMode(input) } : {}),
    minLevel,
    maxLevel,
    targetCount,
    createdAt,
    ncmCodes: [],
    ncmAbilityTags: []
  }
}

function normalizeMathPracticeAssignment(input, { id, title, targetCount, createdAt }) {
  const operations = normalizeOperationsList(input.operations)
  const numberRange = normalizeNumberRange(input.numberRange)
  const settings = normalizeSettings(input.settings)

  return {
    id,
    kind: 'math_practice',
    title,
    operations,
    numberRange,
    settings,
    targetCount,
    createdAt,
    problemTypes: [],
    minLevel: 1,
    maxLevel: 12,
    ncmCodes: [],
    ncmAbilityTags: []
  }
}

// Same tables as the pupil drill (ALL_TABLES); a table assignment is done when every fact is right.
export const ASSIGNABLE_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
export const FOCUS_MODE_LABELS = { discover: 'FOKUS', choose: 'KONTROLL', multi: 'MULTI' }

function normalizeTables(values) {
  const list = Array.isArray(values) ? values.map(Number) : []
  return ASSIGNABLE_TABLES.filter(table => list.includes(table))
}

function normalizeFocusMode(value) {
  return Object.hasOwn(FOCUS_MODE_LABELS, value) ? value : 'discover'
}

function normalizeOperationsList(ops) {
  const list = Array.isArray(ops) ? ops : []
  const valid = ['addition', 'subtraction', 'multiplication', 'division']
  const unique = []
  for (const op of list) {
    const normalized = String(op || '').trim()
    if (!valid.includes(normalized)) continue
    if (!unique.includes(normalized)) unique.push(normalized)
  }
  return unique.length > 0 ? unique : ['addition']
}

function normalizeNumberRange(range) {
  if (!range || typeof range !== 'object') {
    return {
      first: { min: 0, max: 10, filter: 'all' },
      second: { min: 0, max: 10, filter: 'all' }
    }
  }

  const normalizeNumRange = (numRange) => {
    if (!numRange || typeof numRange !== 'object') {
      return { min: 0, max: 10, filter: 'all' }
    }
    const min = Math.max(0, Number(numRange.min) || 0)
    const max = Math.max(min, Number(numRange.max) || 10)
    const validFilters = ['all', 'even', 'odd', 'ten', 'five']
    const filter = validFilters.includes(String(numRange.filter || '')) ? String(numRange.filter) : 'all'
    return { min, max, filter }
  }

  return {
    first: normalizeNumRange(range.first),
    second: normalizeNumRange(range.second)
  }
}

function normalizeSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    return {
      maxTimePerProblem: 120,
      randomizeOrder: false,
      hideCountdown: false
    }
  }
  return {
    maxTimePerProblem: Math.max(5, Number(settings.maxTimePerProblem) || 120),
    randomizeOrder: Boolean(settings.randomizeOrder),
    hideCountdown: Boolean(settings.hideCountdown)
  }
}

function normalizeProblemTypes(problemTypes) {
  const list = Array.isArray(problemTypes) ? problemTypes : []
  const unique = []
  for (const item of list) {
    const normalized = String(item || '').trim()
    if (!KNOWN_OPERATION_TYPES.has(normalized)) continue
    if (!unique.includes(normalized)) unique.push(normalized)
  }
  if (unique.length === 0) return ['addition']
  return unique
}

function normalizeCodeList(list) {
  const values = Array.isArray(list) ? list : []
  return Array.from(new Set(
    values
      .map(item => String(item || '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim())
      .filter(Boolean)
  ))
}

function normalizeTagList(list) {
  const values = Array.isArray(list) ? list : []
  return Array.from(new Set(
    values
      .map(item => String(item || '').trim())
      .filter(Boolean)
  ))
}

function normalizePositiveInt(value, fallback) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return fallback
  return Math.max(1, Math.round(numeric))
}

function clampLevel(level) {
  return Math.max(1, Math.min(12, Number(level) || 1))
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value) {
  let base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padding = base64.length % 4
  if (padding === 2) base64 += '=='
  else if (padding === 3) base64 += '='
  else if (padding !== 0) throw new Error('Invalid base64url')
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
