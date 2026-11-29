import { useState } from 'react'
import { createAssignment } from '../../../lib/assignments'
import { OPERATION_LABELS } from '../../../lib/operations'
import { builderAssignment } from '../../../lib/assignmentBuilder'

const FIELD = 'rounded border border-gray-300 px-1.5 py-0.5 text-sm'
// Bara de fyra raknesatten. Brak, procent, prioriteringsregler och algebra har egna
// knappar under Domaner, sa inget namn star pa tva stallen.
const OPERATIONS = ['addition', 'subtraction', 'multiplication', 'division']
const LEVELS = Array.from({ length: 12 }, (_, index) => index + 1)
const CHIP = 'rounded-md border px-1.5 py-0.5 text-sm'

// Simon 2026-11-29: one module instead of Domäner plus Eget uppdrag. Several kinds
// can be combined in the same assignment, which the old "Kombination" button could
// not express. Own number ranges live in Skapa egna and have no level of their own,
// so that button stays disabled while the level is adapted to the pupil.
export default function AssignmentBuilder({ onCreated, breakGames, workspaces, onOpenCustom }) {
  const [form, setForm] = useState({ operations: ['multiplication'], count: 8, mode: 'adaptive', from: 1, to: 6, level: 4 })
  const set = patch => setForm(value => ({ ...value, ...patch }))
  const toggle = id => set({
    operations: form.operations.includes(id) ? form.operations.filter(value => value !== id) : [...form.operations, id]
  })
  const levelSelect = (key, label) => <label className="flex items-center gap-1">{label}
    <select aria-label={label} className={FIELD} value={form[key]} onChange={event => set({ [key]: Number(event.target.value) })}>
      {LEVELS.map(level => <option key={level} value={level}>{level}</option>)}
    </select></label>
  const adapted = form.mode === 'adaptive'
  const preview = builderAssignment(form).title
  return <fieldset className="text-sm" aria-label="Räkneuppdrag">
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Räknesätt">
      {OPERATIONS.map(operation => <button key={operation} type="button" aria-pressed={form.operations.includes(operation)}
        onClick={() => toggle(operation)}
        className={`${CHIP} ${form.operations.includes(operation)
          ? 'border-sky-400 bg-sky-600 font-medium text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
        {OPERATION_LABELS[operation] || operation}</button>)}
    </div>
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5" role="radiogroup" aria-label="Hur nivån väljs">
      <label className="flex items-center gap-1">Antal
        <input aria-label="Antal uppgifter" type="number" min="1" max="200" className={`${FIELD} w-16`} value={form.count}
          onChange={event => set({ count: event.target.value })} /></label>
      {[['adaptive', 'Anpassad efter eleven'], ['staircase', 'Från lätt till svår'], ['fixed', 'Bestämd nivå']].map(([mode, label]) =>
        <label key={mode} className="flex items-center gap-1">
          <input type="radio" name="assignment-level-mode" checked={form.mode === mode} onChange={() => set({ mode })} />{label}</label>)}
      {form.mode === 'staircase' && <>{levelSelect('from', 'Från nivå')}{levelSelect('to', 'till')}</>}
      {form.mode === 'fixed' && levelSelect('level', 'Nivå')}
      <button type="button" disabled={form.operations.length === 0}
        className="rounded-md border border-sky-300 bg-sky-100 px-1.5 py-0.5 font-medium text-sky-900 hover:bg-sky-200 disabled:opacity-50"
        onClick={() => {
          const assignment = createAssignment({ ...builderAssignment(form), breakGames, ...(workspaces ? { workspaces } : {}) })
          if (assignment) onCreated(assignment)
        }}>Skapa uppdrag</button>
    </div>
    {onOpenCustom && <details className="mt-1.5 border-t border-dashed border-gray-200 pt-1">
      <summary className="cursor-pointer text-xs font-semibold text-sky-800">Fler inställningar</summary>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <button type="button" disabled={adapted} onClick={() => onOpenCustom(form.operations)}
          className="rounded-md border border-gray-300 bg-white px-1.5 py-0.5 text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50">
          Egna tal, filter och ordning…
        </button>
        <span className="text-xs text-gray-600">{adapted
          ? 'Egna tal går inte ihop med en nivå som anpassas efter eleven. Välj Från lätt till svår eller Bestämd nivå först.'
          : 'Öppnar Skapa egna med de valda räknesätten ifyllda.'}</span>
      </div>
    </details>}
    <p className="mt-1 text-xs text-gray-600">
      {form.operations.length === 0 ? 'Välj minst ett räknesätt.' : `Blir: ${preview}`}
    </p>
  </fieldset>
}
