import { useId, useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import QuestionText from '../../QuestionText'
import { approvedMisconception } from '../../../domains/predictableErrors/misconceptions.js'
import { SCREENING_GROUP_LABELS_SV, screeningAnswerGroup } from '../../../lib/screeningMisconceptions.js'
import './diagnosticScreening.css'

// A wrong answer is named by its group among the misconception cards (see `classified`).
const labels = { correct: 'Rätt svar', incorrect: 'Fel svar',
  incomplete: 'Ofullständigt svar', unanswered: 'Ej svar', unassessed: 'Skrivsvar – inte bedömt' }
const colors = { correct: 'screening-answer--correct', incorrect: 'screening-answer--incorrect',
  incomplete: 'screening-answer--incomplete', unanswered: 'screening-answer--unanswered',
  unassessed: 'screening-answer--unanswered', M: 'screening-answer--M', P: 'screening-answer--P', Ö: 'screening-answer--transfer' }

// `classified` is the answer as the misconception cards classify it, when available.
export default function DiagnosticScreeningCell({ item, classified, pupilName, prompt, onOpen }) {
  const id = useId()
  const [position, setPosition] = useState(null)
  const timer = useRef(null)
  const button = useRef(null)
  const summary = item.screening
  const teacher = item.teacherAssessment
  const status = teacher?.answerStatus || summary?.answerStatus || 'unanswered'
  const signals = summary?.signals || []
  // Teacher marks sit beside the app's signals: L for a teacher's verdict or typed answer, F for a noted misconception.
  const marks = [teacher && (teacher.markedCorrect || teacher.teacherAnswer) && { code: 'L', label: 'Lärarbedömt',
    message: [teacher.markedCorrect && 'Läraren räknar svaret som rätt.', teacher.teacherAnswer
      && `Lärarens inskrivna svar: ${teacher.teacherAnswer} (${labels[teacher.teacherAnswerStatus]?.toLowerCase() || 'okänt'}).`].filter(Boolean).join(' ') },
  // F covers both the teacher's picks from the approved list and free text.
  (teacher?.misconception || teacher?.misconceptionIds?.length) && { code: 'F', label: 'Felförståelse', message: `Felförståelse: ${[
    ...(teacher.misconceptionIds ?? []).map(id => approvedMisconception(id)?.titleSv).filter(Boolean), teacher.misconception].filter(Boolean).join('; ')}` }].filter(Boolean)
  const pupilValue = summary?.explicitAnswer ?? null
  const value = pupilValue ?? teacher?.teacherAnswer ?? '—'
  // Written answers can be long; the cell shows a start and the tooltip and review show all of it.
  const shortValue = value.length > 24 ? `${value.slice(0, 22).trimEnd()}…` : value
  const card = status === 'incorrect' && classified?.status === 'incorrect' && classified.bucket ? screeningAnswerGroup(classified) : null
  // The teacher hid it as a slip in the pupil analysis; the cards leave it out too.
  const hidden = classified?.hiddenSlip === true
  const cardLine = card && (card.group === 'misconception'
    ? `Felförståelsekort: ${card.misconceptions.map(m => m.titleSv).join('; ')}.` : `Bland felförståelserna: ${SCREENING_GROUP_LABELS_SV[card.group]}.`)
  const label = teacher && teacher.answerStatus !== summary?.answerStatus ? `${labels[status]} enligt läraren`
    : hidden ? 'Fel svar, dolt som slarv'
    : card ? `Fel svar, ${card.group === 'unexplained' ? 'oförklarat' : SCREENING_GROUP_LABELS_SV[card.group].toLowerCase()}` : labels[status]
  useEffect(() => () => clearTimeout(timer.current), [])
  function show() {
    clearTimeout(timer.current)
    const rect = button.current.getBoundingClientRect()
    setPosition({ left: Math.max(8, Math.min(window.innerWidth - 292, rect.left)),
      top: rect.top > window.innerHeight / 2 ? rect.top - 8 : rect.bottom + 8,
      above: rect.top > window.innerHeight / 2 })
  }
  function hideSoon() { timer.current = setTimeout(() => setPosition(null), 120) }
  return <>
    <button ref={button} type="button" disabled={!item.attemptId} onClick={() => { setPosition(null); onOpen(item) }}
      onMouseEnter={show} onMouseLeave={hideSoon} onFocus={show} onBlur={() => setPosition(null)}
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setPosition(null) } }}
      aria-describedby={position ? id : undefined}
      aria-label={`${pupilName}, ${prompt}, svar ${value}, ${label}${[...signals, ...marks].length ? `, ${[...signals, ...marks].map(signal => signal.label).join(', ')}` : ''}`}
      className={`w-full min-w-16 rounded px-1.5 py-0.5 font-semibold tabular-nums outline-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-default ${status === 'correct' ? colors.correct : colors[signals[0]?.code] || colors[status]}${teacher?.misconception || teacher?.misconceptionIds?.length ? ' screening-answer--flagged' : ''}`}>
      {shortValue}{[...signals, ...marks].map(signal => <span key={signal.code} className="ml-1 text-[10px] font-medium">{signal.code}</span>)}
    </button>
    {position && createPortal(<div id={id} role="tooltip" onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hideSoon}
      className="fixed z-[100] w-[280px] rounded border border-slate-300 bg-white p-2 text-sm text-slate-800 shadow-lg"
      style={{ left: position.left, top: position.top, transform: position.above ? 'translateY(-100%)' : undefined }}>
      <strong className="whitespace-pre-wrap"><QuestionText>{prompt}</QuestionText></strong>
      {value.length > 24
        ? <><p className="mt-1 font-medium">Elevens svar</p><p className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words">{value}</p></>
        : <dl className="mt-1 grid grid-cols-2 gap-x-3"><dt>Elevens svar</dt><dd className="text-right font-semibold">{pupilValue ?? '—'}</dd>
          <dt>Rätt svar</dt><dd className="text-right font-semibold"><QuestionText>{summary?.expectedAnswer ?? '—'}</QuestionText></dd></dl>}
      {cardLine && <p className="mt-1 border-t border-slate-200 pt-1">{cardLine}</p>}
      {[...signals, ...marks].map(signal => <p key={signal.code} className="mt-1 border-t border-slate-200 pt-1">{signal.message}</p>)}
      <p className="mt-1 text-xs text-slate-600">{label} · {item.status === 'submitted' ? 'Inlämnat' : 'Pågående'}</p>
    </div>, document.body)}
  </>
}
