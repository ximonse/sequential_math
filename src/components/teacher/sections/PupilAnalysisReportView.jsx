import { useRef, useState } from 'react'
import QuestionText from '../../QuestionText.jsx'
import DiagnosticAttemptHistory from './DiagnosticAttemptHistory.jsx'
import ContrastFollowUp from './ContrastFollowUp.jsx'
import MultiContrastFollowUp from './MultiContrastFollowUp.jsx'
import { isSimpleFactItem } from '../../../lib/repeatCheck.js'
import { didacticPackage } from '../../../lib/didacticFollowUp.js'
import { slipExclusionKey } from '../../../lib/slipExclusionKey.js'
import { teacherAssessedNote } from '../../../lib/evidenceTeacherAssessment.js'
import ReportReviewNote from '../ReportReviewNote.jsx'
import WorkEvidenceNote from '../WorkEvidenceNote.jsx'
import { contrastFollowUpEligible } from '../../../lib/practiceModes.js'
import { diagnosticRequest } from './diagnosticRequest.js'
import { OPERATION_LABELS } from '../../../lib/operations.js'
import { CONTRAST_LABELS_SV } from '../../../domains/predictableErrors/contrast.js'
import { GAVE_UP_MODELS, NOT_METHOD_MODELS } from '../../../domains/predictableErrors/catalog.js'
import { meetsPattern } from '../../../lib/modelPattern.js'
import { modelDescription } from '../../../domains/predictableErrors/modelDescriptions.js'
import { approvedMisconception, misconceptionsForModel } from '../../../domains/predictableErrors/misconceptions.js'
import '../../../dev/diagnosticGridPrototype.css'

const originLabels = { rule: 'Regelbaserad analys', ai: 'AI-formulerad tolkning – behöver lärargranskning', teacher: 'Lärarformulerad tolkning' }
const SYMBOLS = { addition: '+', subtraction: '−', multiplication: '·', division: '/' }

const questionText = entry => entry?.question.promptText || entry?.question.promptSv || (() => {
  const { a, b } = entry?.question.values || {}
  const symbol = SYMBOLS[entry?.question.operation]
  return symbol && a !== undefined && b !== undefined ? `${a} ${symbol} ${b}` : OPERATION_LABELS[entry?.question.operation] || 'uppgift'
})()
const titleFor = item => (item.signalCode && CONTRAST_LABELS_SV[item.signalCode])
  || (item.basis === 'existing_signal' ? 'Tidigare felmarkering' : String(item.textSv).split('. ')[0])
// The misconceptions behind a card's model, as on the screening cards (Simon 2026-11-15).
const misconceptionTitles = item => item.signalCode ? misconceptionsForModel(item.signalCode).map(m => m.titleSv) : []
const SCOPE_LABELS = { addition: 'addition', subtraction: 'subtraktion', multiplication: 'multiplikation', division: 'division',
  decimal_addition: 'decimaladdition', decimal_subtraction: 'decimalsubtraktion' }
// One edge colour per area, with the area name beside the title for those who cannot rely on colour.
const AREAS = {
  addition: ['Addition', '#1d4ed8'], subtraction: ['Subtraktion', '#be185d'], multiplication: ['Multiplikation', '#6d28d9'],
  division: ['Division', '#0f766e'], fractions: ['Bråk', '#c2410c'], percentage: ['Procent', '#a16207'],
  algebra: ['Algebra', '#15803d'], arithmetic_expressions: ['Uttryck', '#475569'], number_fluency: ['Talflyt', '#0e7490']
}
function areaOf(entry) {
  const result = entry?.interpretation.predictable, scope = String(result?.scope || '')
  const key = result?.domain && result.domain !== 'arithmetic' ? result.domain
    : scope.replace(/^decimal_/u, '') || entry?.question.operation
  const [label, color] = AREAS[key] || ['Övrigt', '#64748b']
  return { label: scope.startsWith('decimal_') ? `${label} med decimaltal` : label, color }
}
// The caveat stands once at the top of the report, not in every card.
const withoutCaveat = text => String(text).replace(/\s*Det är en beräknad kandidat, inte en fastställd elevmetod\.?/u, '').trim()
const shortDate = timestamp => timestamp ? new Date(timestamp).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }) : ''

export default function PupilAnalysisReportView({ report, savedItem, baseUrl, studentId, classId, onHideSlip, canCreateScreening = true }) {
  const [selected, setSelected] = useState(null)
  const [original, setOriginal] = useState(null)
  const [message, setMessage] = useState('')
  const [chosen, setChosen] = useState(() => new Set())
  const activeRef = useRef(null)
  const byRef = new Map(report.evidence.map(entry => [entry.ref, entry]))
  const reviewFor = item => {
    if (!savedItem) return null
    const check = savedItem.checkIns.at(-1), decision = check?.decisions.find(value => value.hypothesisId === item.id)
    return { studentId, reportId: savedItem.id, reportVersion: savedItem.version, hypothesisId: item.id,
      checkInRevision: check?.revision ?? 0, decision: decision?.decision ?? 'undecided',
      interpretationSv: decision?.interpretationSv ?? '', goalSv: check?.goalSv ?? '' }
  }
  // The server's shared interpretation sets each card's strength (B1, B2). Reports
  // saved before it carry only supportCount; they are judged as they were then.
  const pattern = item => meetsPattern(item.signalCode, item.supportRefs.map(ref => byRef.get(ref)).filter(Boolean))
  const strength = item => ({ insufficient: 'single', below_pattern: 'below', contradicted: 'contradicted' })[item.evidenceStatus]
    ?? (pattern(item) ? 'pattern' : 'below')
  // Giving up or clicking past, on at least three different tasks: its own signal.
  const gaveUp = item => GAVE_UP_MODELS.has(item.signalCode) && strength(item) !== 'below'
  // Input and answer observations explain no method (catalogue kinds).
  const noMethod = item => !gaveUp(item) && NOT_METHOD_MODELS.has(item.signalCode)
  // A requirement not met (three tasks, or speed training not repeated): too little
  // evidence, never called a slip (B1). One answer otherwise stays a card marked
  // "Enstaka svar", as before, so it can still be followed up.
  const single = item => !gaveUp(item) && !noMethod(item) && strength(item) === 'below'
  const contradicted = item => !gaveUp(item) && !noMethod(item) && strength(item) === 'contradicted'
  const suspicion = item => !gaveUp(item) && !noMethod(item) && ['pattern', 'single'].includes(strength(item))
  const suspicions = report.hypotheses.filter(suspicion)
  // Suspicions beyond the reviewed cards, with less evidence: listed smaller further down.
  const more = (report.moreHypotheses ?? []).map((item, index) => ({ ...item, id: `more-${index + 1}` }))
  const moreSuspicions = more.filter(suspicion)
  const singles = [...report.hypotheses, ...more].filter(single)
  const contradictedItems = [...report.hypotheses, ...more].filter(contradicted)
  const gaveUpItems = [...report.hypotheses, ...more].filter(gaveUp)
  // Suspicions that can share one screening: computed, outside the didactic
  // packages, and not revised or rejected by the teacher.
  const [askAgain, setAskAgain] = useState('')
  // Simple facts (tables, small sums) are asked again; other suspicions need reviewed contrast questions.
  const simple = item => isSimpleFactItem(item, report)
  // Creating screenings (contrast, Fråga igen) needs a school administrator; every teacher can read.
  const creatable = item => Boolean(studentId) && canCreateScreening && contrastFollowUpEligible(item, report)
  const combinable = item => creatable(item)
    && (simple(item) || item.followUp?.delivery === 'reviewed_bank')
    && !didacticPackage(item.signalCode, byRef.get(item.supportRefs[0])?.interpretation.predictable?.scope)
    && !['revised', 'rejected'].includes(reviewFor(item)?.decision)
  const chosenItems = suspicions.filter(item => chosen.has(item.id) && combinable(item))
  const toggle = id => setChosen(value => { const next = new Set(value); if (next.has(id)) next.delete(id); else next.add(id); return next })
  const slips = [...report.hypotheses, ...more].filter(noMethod)

  const detail = entry => selected?.ref === entry.ref && <section className="mt-1 mb-2 rounded border border-slate-300 p-3" aria-label="Rapportens källsvar">
    <QuestionText>{questionText(entry)}</QuestionText>
    <p>Elevens svar: {String(entry.answer.studentAnswer ?? 'saknas')} · Facit: {String(entry.answer.correctAnswer ?? 'manuell bedömning')}
      {entry.answer.teacherAssessed && <span className="text-sm"> · {teacherAssessedNote(entry.answer)}</span>}</p>
    <WorkEvidenceNote work={entry.interpretation.work} review={entry.teacherReview} />
    <p className="text-sm">{new Date(entry.timestamp).toLocaleString('sv-SE')} · {entry.source === 'practice' ? 'Träning' : 'Screening'}</p>
    {entry.source === 'screening' && <button type="button" className="mt-2 rounded border px-2 py-0.5 text-sm" onClick={async () => {
      setMessage('Hämtar originalet…')
      try {
        const params = new URLSearchParams({ resource: 'evidence', source: report.source, from: report.period.from, to: report.period.to,
          ref: entry.ref, snapshotRevision: report.snapshotRevision })
        const response = await diagnosticRequest(`${baseUrl}&${params}`)
        if (activeRef.current !== entry.ref) return
        if (!response.ok) throw new Error(response.status === 409 ? 'Källan har ändrats sedan rapporten sparades. Rapportens sparade svar är kvar; hämta ett nytt underlag för aktuellt räknehäfte.' : response.data.error)
        setOriginal(response.data.entry); setMessage('Originalet är hämtat utan ändringar.')
      } catch (error) { if (activeRef.current === entry.ref) setMessage(error.message || 'Originalet kunde inte hämtas.') }
    }}>Visa sparat räknehäfte</button>}
    {message && <p role="status" className="text-sm mt-2">{message}</p>}
    {original?.ref === entry.ref && original.detail && <DiagnosticAttemptHistory snapshot={original.detail.snapshot} task={original.question}
      imageContext={{ teacher: true, assignmentId: original.reference.assignmentId, classId: original.context.classIdAtAttempt }} />}
  </section>

  // One row per answer: task, the pupil's answer, the key, date and source. No click needed to read it.
  const rows = (refs, { wrong = true, note } = {}) => <ul className="mt-1 mb-1 space-y-0.5 tabular-nums">
    {refs.map((ref, index) => {
      const entry = byRef.get(ref)
      if (!entry) return null
      const text = questionText(entry)
      return <li key={ref}>
        <div className={`flex flex-wrap items-baseline gap-x-3 rounded px-2 py-0.5 ${wrong ? 'bg-blue-50' : 'bg-green-50'}`}>
          <span className="min-w-28"><QuestionText>{/^[\d\s+−\-·×*/:.,]+$/u.test(text) ? `${text} =` : text}</QuestionText></span>
          <span className={`font-semibold ${wrong ? 'text-red-700' : 'text-green-700'}`}>{String(entry.answer.studentAnswer ?? '–')}
            {entry.answer.teacherAssessed && <span className="ml-1 text-[10px] font-medium" title={teacherAssessedNote(entry.answer)}>L</span>}</span>
          {wrong && <span className="text-sm">rätt <QuestionText>{String(entry.answer.correctAnswer ?? '?')}</QuestionText></span>}
          {note?.(entry) && <span className="text-xs text-slate-600">{note(entry)}</span>}
          <span className="ml-auto text-xs text-slate-600">{entry.source === 'practice' ? 'träning' : 'screening'} {shortDate(entry.timestamp)}</span>
          {wrong && onHideSlip && slipExclusionKey(entry) && <button type="button" className="text-xs underline text-slate-700"
            aria-label={`Dölj som slarv: ${text}`} onClick={() => onHideSlip(slipExclusionKey(entry))}>Dölj som slarv</button>}
          <button type="button" className="text-xs underline text-slate-700" aria-expanded={selected?.ref === ref}
            aria-label={`Visa svar ${index + 1}: ${text}`} onClick={() => {
              const next = selected?.ref === ref ? null : entry
              activeRef.current = next?.ref ?? null; setSelected(next); setOriginal(null); setMessage('')
            }}>{selected?.ref === ref ? 'Dölj' : 'Detaljer'}</button>
        </div>
        {detail(entry)}
      </li>
    })}
  </ul>

  return <section aria-label="Analysrapport" className="mt-3 text-slate-900">
    <p className="text-sm text-slate-600">{originLabels[report.provenance.kind]} · {report.period.from}–{report.period.to} · {report.source === 'practice' ? 'Träning' : report.source === 'screening' ? 'Screening' : 'Träning och screening'} · {report.counts.total} svar: {report.counts.correct} rätt, {report.counts.incorrect} fel{(() => { const other = report.counts.total - report.counts.correct - report.counts.incorrect; return other ? `, övriga ${other}` : '' })()}.</p>
    <p className="mt-2 border-l-4 border-slate-300 pl-2 text-sm text-slate-700">Misstankarna är uträknade ur elevens svar: appen räknar fram vad en elev med felförståelsen skulle svara och jämför. De är inte diagnoser. Pröva dem med kontrastfrågor eller samtal.</p>

    <h5 className="mt-4 text-base font-semibold">Misstänkta felförståelser</h5>
    {!suspicions.length && <p className="text-sm">Inga felsvar i perioden passar en känd felförståelse.</p>}
    {suspicions.map(item => {
      const first = byRef.get(item.supportRefs[0])
      const description = item.signalCode ? modelDescription(item.signalCode, first?.interpretation.predictable?.scope) : null
      const weak = item.evidenceStatus === 'insufficient'
      // The area colour is an inset shadow, since the teacher themes override border colours.
      const area = areaOf(first)
      return <div key={item.id} data-hypothesis={item.signalCode || item.id} data-area={area.label}
        className="mt-3 border border-slate-200 py-2 pl-5 pr-3" style={{ boxShadow: `inset 7px 0 0 ${area.color}` }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h6 className="text-base font-semibold">
            <span className="mr-2 text-xs font-bold uppercase tracking-wide" style={{ color: area.color }}>{area.label}</span>
            {misconceptionTitles(item).join(' · ') || titleFor(item)}{suspicions.filter(other => other.signalCode && other.signalCode === item.signalCode).length > 1
            && SCOPE_LABELS[first?.interpretation.predictable?.scope] ? ` · ${SCOPE_LABELS[first.interpretation.predictable.scope]}` : ''}
            {misconceptionTitles(item).length > 0 && <span className="block text-sm font-normal text-slate-600">Felmodell: {titleFor(item)}</span>}</h6>
          <span className="flex items-center gap-2">
            {combinable(item) && <label className="flex items-center gap-1 text-xs">
              <input type="checkbox" checked={chosen.has(item.id)} onChange={() => toggle(item.id)} /> Pröva tillsammans</label>}
            <span className={`rounded px-1.5 text-xs font-semibold ${weak ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-900'}`}>{weak ? 'Enstaka svar' : 'Misstanke'}</span>
          </span>
        </div>
        <p className="mt-1 text-sm"><strong>{item.supportCount} felsvar stämmer</strong>
          {item.counterCount ? ` · ${item.counterCount} rätt på jämförbara uppgifter där felet kunde ha synts` : ''}</p>
        <p className="mt-1 text-sm">{description?.thinkingSv || withoutCaveat(item.textSv)}</p>
        {rows(item.supportRefs)}
        {item.counterRefs.length > 0 && <>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-600">Rätt trots att felet kunde synas</p>
          {rows(item.counterRefs, { wrong: false })}
        </>}
        <p className="mt-2 text-sm"><strong>Nästa steg:</strong> {item.nextCheckSv}</p>
        <ReportReviewNote review={reviewFor(item)} />
        {creatable(item) && simple(item) && (askAgain === item.id
          ? <MultiContrastFollowUp items={[item]} report={report} reviewFor={reviewFor} studentId={studentId} classId={classId} baseUrl={baseUrl} />
          : <button type="button" className="mt-2 rounded border px-2 py-1 text-sm" onClick={() => setAskAgain(item.id)}>Fråga igen</button>)}
        {creatable(item) && !simple(item) && <ContrastFollowUp key={`${item.id}:${savedItem?.checkIns.at(-1)?.revision ?? 0}`} item={item} report={report} reportReview={reviewFor(item)} studentId={studentId} classId={classId} baseUrl={baseUrl} />}
        {description?.openersSv?.length > 0 && <details className="mt-2 text-sm"><summary>Samtalsingångar</summary>
          <ul className="list-disc pl-5">{description.openersSv.map((value, i) => <li key={i}>{value}</li>)}</ul>
          {description.sourceSv && <p className="mt-1 text-xs text-slate-600">{description.sourceSv}</p>}
        </details>}
      </div>
    })}

    {moreSuspicions.length > 0 && <section className="mt-4" aria-label="Fler misstankar med mindre underlag">
      <h5 className="text-sm font-semibold">Fler misstankar med mindre underlag ({moreSuspicions.length})</h5>
      <p className="text-xs text-slate-600">Färre felsvar än korten ovan. De stäms inte av; läs dem som tecken att hålla ögonen på.</p>
      {moreSuspicions.map(item => <div key={item.id} data-hypothesis={item.signalCode} className="mt-2 text-sm">
        <p className="font-semibold">{misconceptionTitles(item).join(' · ') || titleFor(item)} · {item.supportCount} felsvar
          {misconceptionTitles(item).length > 0 && <span className="ml-1 font-normal text-slate-600">({titleFor(item)})</span>}</p>
        {rows(item.supportRefs)}
      </div>)}
    </section>}

    {singles.length > 0 && <section className="mt-4" aria-label="Enstaka svar, för lite underlag">
      <h5 className="text-base font-semibold">Enstaka svar, för lite underlag</h5>
      <p className="text-sm text-slate-600">Felsvar som passar en felförståelse men behöver fler svar, eller som kommer från snabbhetsträning och inte har upprepats. Håll ögonen på dem.</p>
      {singles.map(item => <div key={item.id} data-hypothesis={item.signalCode} className="mt-2 text-sm">
        <p className="font-semibold">{misconceptionTitles(item).join(' · ') || titleFor(item)} · {item.supportCount} felsvar
          {item.counterCount ? ` · ${item.counterCount} rätt på jämförbara uppgifter` : ''}</p>
        {rows(item.supportRefs)}
      </div>)}
    </section>}

    {contradictedItems.length > 0 && <section className="mt-4" aria-label="Motsagda av rätta svar">
      <h5 className="text-base font-semibold">Motsagda av rätta svar</h5>
      <p className="text-sm text-slate-600">Felsvaren passar en felförståelse, men eleven har svarat rätt på fler jämförbara uppgifter. Troligen ingen felförståelse.</p>
      {contradictedItems.map(item => <div key={item.id} data-hypothesis={item.signalCode} className="mt-2 text-sm">
        <p className="font-semibold">{misconceptionTitles(item).join(' · ') || titleFor(item)} · {item.supportCount} felsvar, {item.counterCount} rätt på jämförbara uppgifter</p>
        {rows(item.supportRefs)}
        {item.counterRefs?.length > 0 && rows(item.counterRefs, { wrong: false })}
      </div>)}
    </section>}

    {report.teacherMisconceptions?.length > 0 && <section className="mt-4" aria-label="Felförståelser du har valt">
      <h5 className="text-base font-semibold">Felförståelser du har valt</h5>
      <p className="text-sm text-slate-600">Dina val ur listan i screeningens elevgenomgång.</p>
      {report.teacherMisconceptions.map(item => <div key={item.misconceptionId} className="mt-2">
        <p className="text-sm font-semibold">{approvedMisconception(item.misconceptionId)?.titleSv ?? 'Felförståelse som inte längre finns i listan'} · {item.count} svar</p>
        {rows(item.refs)}
      </div>)}
    </section>}

    {chosenItems.length === 1 && <p className="mt-3 text-sm">Välj minst en misstanke till för att pröva dem i samma screening.</p>}
    {chosenItems.length >= 2 && <MultiContrastFollowUp key={chosenItems.map(item => item.id).join('|')} items={chosenItems} report={report}
      reviewFor={reviewFor} studentId={studentId} classId={classId} baseUrl={baseUrl} />}

    {(() => {
      const explained = new Set([...report.hypotheses, ...more].flatMap(item => item.supportRefs).concat((report.repeatedTasks ?? []).flatMap(task => task.wrongRefs),
        (report.teacherMisconceptions ?? []).flatMap(item => item.refs)))
      // All of the period's unexplained answers since the shared interpretation; older reports kept the first twenty answers.
      const unexplained = report.unexplainedRefs ?? (report.exampleRefs || []).filter(ref => byRef.get(ref)?.answer.status === 'incorrect' && !explained.has(ref))
      return unexplained.length > 0 && <>
        <h5 className="mt-4 text-base font-semibold">Fel som appen inte kan förklara</h5>
        <p className="text-sm text-slate-600">{report.unexplainedRefs
          ? `${report.unexplainedCount} under perioden${report.unexplainedCount > unexplained.length ? `, de ${unexplained.length} senaste visas` : ''}.`
          : 'Bland periodens första 20 svar.'} Här behövs ditt eget öga eller ett samtal med eleven.</p>
        {rows(unexplained)}
      </>
    })()}

    {report.repeatedTasks?.length > 0 && <section className="mt-4" aria-label="Samma felsvar flera gånger">
      <h5 className="text-base font-semibold">Samma felsvar flera gånger</h5>
      <p className="text-sm text-slate-600">{report.repeatedTasks[0].answer !== undefined
        ? 'Samma felsvar på samma uppgift minst tre gånger. Troligen ett inlärt fel faktum.'
        : 'Uppgifter eleven svarat fel på minst tre gånger, oavsett vilket svar.'}</p>
      {report.repeatedTasks.map(task => <details key={task.wrongRefs[0]} className="mt-1">
        <summary className="text-sm"><strong>{questionText(byRef.get(task.wrongRefs[0]))}</strong>{task.answer !== undefined ? ` = ${task.answer}` : ''}: fel {task.wrongCount} gånger{task.correctCount ? `, rätt ${task.correctCount}` : ''}</summary>
        {rows(task.wrongRefs)}
      </details>)}
    </section>}

    {gaveUpItems.length > 0 && <section className="mt-4" aria-label="Ger upp eller klickar förbi">
      <h5 className="text-base font-semibold">Ger upp eller klickar förbi</h5>
      <p className="text-sm text-slate-600">Samma svar på minst tre olika uppgifter. Det är inget räknefel. Prata med eleven om varför.</p>
      {gaveUpItems.map(item => <div key={item.id} className="mt-2">
        <p className="text-sm font-semibold">{titleFor(item)} · {item.supportCount} svar</p>
        {rows(item.supportRefs)}
      </div>)}
    </section>}

    {slips.length > 0 && <details className="mt-4"><summary className="font-semibold">Inmatning och svar utan metodförklaring ({slips.reduce((sum, item) => sum + item.supportCount, 0)} svar)</summary>
      <p className="mt-1 text-sm text-slate-600">Felskrivningar och svar som appen känner igen men som inte visar en metod. Hålls isär från felförståelser.</p>
      {slips.map(item => <div key={item.id} className="mt-2">
        <p className="text-sm font-semibold">{titleFor(item)}</p>
        {rows(item.supportRefs)}
      </div>)}
    </details>}

    {report.strengths.length > 0 && <details className="mt-3"><summary className="font-semibold">Det som fungerar ({report.strengths.length} områden)</summary>
      {report.strengths.map(item => <div key={item.id} className="mt-2">
        <p className="text-sm font-semibold">{OPERATION_LABELS[byRef.get(item.refs[0])?.question.operation] || 'Område'}</p>
        {rows(item.refs, { wrong: false })}
      </div>)}
    </details>}

    <details className="mt-3 text-sm"><summary>Begränsningar och källrevision</summary>
      {report.limitationsSv.map((value, i) => <p key={i} className="mt-1">{value}</p>)}
      <p className="break-all mt-2">Källrevision: {report.snapshotRevision}</p>
      <p>Instruktionsversion: {report.provenance.instructionVersion}{report.provenance.model ? ` · Modell: ${report.provenance.model}` : ''}</p>
    </details>
  </section>
}
