import { useState } from 'react'
import { findScreeningFigure } from '../../../domains/arithmetic/screeningFigures.js'
import { decodeGeometrySelection, geometryQuestionById } from '../../../domains/geometry/questions.js'
import { geometryPilotAnswers, geometryPilotGoals, isPilotTask, summarizePilotGoal } from '../../../domains/geometry/pilot.js'
import { readAssignmentCompletedAt } from '../../../lib/assignmentQueue.js'
import { ScreeningImage } from '../../student/ScreeningImageQuestion.jsx'

const date = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Stockholm' })

function OriginalAnswer({ answer }) {
  const task = geometryQuestionById[answer.values.geometryTaskId]
  const selected = decodeGeometrySelection(answer.studentAnswer)
  return <details className="border-t border-gray-100 py-1">
    <summary className="cursor-pointer">
      {date.format(answer.timestamp)} · {answer.trainingContext?.assignmentId ? 'Uppdrag' : 'Fri träning'} · {answer.correct ? 'Rätt' : 'Fel'} · {task.promptSv}
    </summary>
    <p className="mt-1 text-xs text-gray-600">{task.taskId} · version {task.taskVersion}</p>
    <ol className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
      {answer.values.optionOrder.map((id, index) => {
        const option = task.options.find(item => item.id === id)
        const name = option.labelSv || findScreeningFigure(option.image?.id, option.image?.version)?.nameSv
        return <li key={id} className="w-28 text-xs">
          {option.image && <ScreeningImage image={option.image} />}
          <p>{index + 1}. {name}</p>
          <p>{selected.includes(id) ? 'Vald' : 'Ej vald'}{task.correctOptionIds.includes(id) && ' · Facit'}</p>
        </li>
      })}
    </ol>
  </details>
}

function hasRotationOmission(answer) {
  const targets = {
    'vt-square-rotation': ['vt-square-upright', 'vt-square-45'],
    'vt-square-recovery': ['vt-square-large', 'vt-square-recovery']
  }
  const pair = targets[answer.values.geometryTaskId]
  return pair && !answer.correct && answer.studentAnswer === pair[0]
}

function PupilEvidence({ student, answers, onAssign, assignment }) {
  const [pending, setPending] = useState(false)
  const [receipt, setReceipt] = useState('')
  const visible = assignment ? answers.filter(answer => answer.trainingContext?.assignmentId === assignment.id)
    : answers.filter(answer => isPilotTask(answer.values.geometryTaskId)
      || answer.values.geometryTaskId === 'square-contrast-rotation'
      || answer.values.geometryTaskId === 'rectangle-contrast-square')
  const omissions = new Set(visible.filter(hasRotationOmission).map(answer => answer.values.geometryTaskId))
  const completed = assignment && readAssignmentCompletedAt(student, assignment.id)
  if (!visible.length) return null

  return <details className="border-t border-gray-200 py-1">
    <summary className="cursor-pointer font-medium">
      {student.name} · {visible.length} svar
      {assignment && (completed ? ' · Uppdrag genomfört' : ' · Uppdrag påbörjat')}
    </summary>
    <p className="mb-1 text-gray-700">{Object.keys(geometryPilotGoals).map(id => {
      const goal = summarizePilotGoal(id, answers)
      return goal.label + (goal.cleared ? ' – grundmålet klarat' : goal.started ? ' – grundmålet övas' : ' – ej påbörjat')
    }).join(' · ')}</p>
    {omissions.size >= 2 && <div className="mb-2 rounded border border-gray-200 p-2">
      <p>Valde bara den upprätta kvadraten i {omissions.size} olika frågor där båda kvadraterna skulle markeras.</p>
      <p className="text-gray-600">Figurens läge eller flervalsinstruktionen kan ha påverkat. Jämför med rätta svar nedan.</p>
      {onAssign && <button type="button" disabled={pending} className="mt-1 rounded border border-blue-200 px-2 py-1 text-blue-900"
        onClick={async () => {
          setPending(true)
          try {
            setReceipt(await onAssign(student, 'geometry-pilot-rotation')
              ? 'Uppföljningen ligger på elevens startsida.'
              : 'Uppföljningen kunde inte delas ut. Försök igen.')
          } catch {
            setReceipt('Uppföljningen kunde inte delas ut. Försök igen.')
          } finally {
            setPending(false)
          }
        }}>Dela ut uppföljning om vridna kvadrater</button>}
      {receipt && <p role="status">{receipt}</p>}
    </div>}
    {visible.map(answer => <OriginalAnswer key={answer.observationId} answer={answer} />)}
  </details>
}

export default function GeometryPilotResults({ students, classIds = [], onAssign, assignment }) {
  const rows = (students || []).flatMap(student => {
    const groupSelected = student.groupIds?.some(id => classIds.includes(id))
    const answers = geometryPilotAnswers([student.recentProblems], groupSelected ? [] : classIds)
    return answers.some(answer => isPilotTask(answer.values.geometryTaskId)) ? [{ student, answers }] : []
  })
  if (!rows.length && !assignment) return null
  return <details className="mt-2 text-sm">
    <summary className="cursor-pointer font-semibold text-blue-800">Cirkel och kvadrat – elevsvar</summary>
    {rows.length ? rows.map(({ student, answers }) => <PupilEvidence
      key={student.studentId} student={student} answers={answers} onAssign={onAssign} assignment={assignment} />)
      : <p>Inga sparade svar i valt elevurval.</p>}
  </details>
}
