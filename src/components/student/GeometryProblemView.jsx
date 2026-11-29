import { usePracticeSpeech } from './session/usePracticeSpeech.js'
import PracticeSpeechControls from './session/PracticeSpeechControls.jsx'
import ScreeningImageQuestion from './ScreeningImageQuestion.jsx'
import { QuestionCard } from './practice/PracticeLayout.jsx'
import { answerOutcome, choiceFeedback, useAnswerReveal } from './session/useAnswerReveal.js'
import { decodeGeometrySelection, encodeGeometrySelection } from '../../domains/geometry/questions.js'

// "En rätt, men du missade en." An incomplete answer keeps what the pupil found.
const WORDS = ['', 'en', 'två', 'tre', 'fyra', 'fem']
const countWord = (count, found = false) => {
  const word = WORDS[count] || String(count)
  if (!found) return word
  return count === 1 ? 'En rätt' : `${word[0].toUpperCase()}${word.slice(1)} rätta`
}

export default function GeometryProblemView({ problem, geometryCompleted, feedback, inputValue, onInputChange, onSubmit, onNext, studentId, speechMode }) {
  const reveal = useAnswerReveal(feedback)
  const task = problem.choiceTask
  const speech = usePracticeSpeech({ studentId, mode: speechMode, cue: problem.id, text: task.promptSv })
  const selected = decodeGeometrySelection(inputValue)
  const pilot = problem.values?.geometryTaskId?.startsWith('vt-') || problem.metadata?.geometryPilot
  const planePractice = !pilot && problem.skill === 'geometry_plane'
    ? (problem.level === 1 ? 'Känn igen' : 'Jämför och namnge') : ''
  const correctLabels = task.options.flatMap((option, index) => task.correctOptionIds.includes(option.id)
    ? [option.labelSv || `Bild ${index + 1}`] : [])
  const outcome = answerOutcome(selected, task.correctOptionIds)
  const missedCount = task.correctOptionIds.length - selected.length
  return <section {...speech.gestureProps} className="rounded-xl border border-gray-200 bg-white p-3 text-gray-800 shadow-sm sm:p-4 [&_.screening-image-question]:text-inherit">
    <div className={`mb-1 flex flex-wrap items-center gap-2 ${pilot ? 'justify-end' : 'justify-between'}`}>
      {!pilot && <div className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-gray-600">
        <p>Geometri · nivå {problem.level}</p>
        {planePractice && <p>{planePractice}</p>}
      </div>}
      <PracticeSpeechControls speech={speech} />
    </div>
    <QuestionCard align="left" size="text"><h3 {...speech.readable(task.promptSv, true)}>{task.promptSv}</h3></QuestionCard>
    <ScreeningImageQuestion task={task} selected={selected} disabled={Boolean(feedback)} readable={speech.readable}
      onChange={ids => onInputChange(encodeGeometrySelection(ids))}
      getFeedback={feedback ? id => choiceFeedback(id, selected, task.correctOptionIds, reveal) : undefined} />
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {reveal && <div className="min-w-0">
        <p role="status" className={`text-xl font-semibold ${feedback.correct ? 'text-green-800' : 'text-gray-800'}`}>
          {feedback.correct ? 'Rätt!'
            : outcome === 'incomplete' ? `${countWord(selected.length, true)}, men du missade ${countWord(missedCount)}.`
            : `Rätt svar är ${correctLabels.join(' och ')}.`}
        </p>
        {task.explanationSv && <p className="mt-1 text-sm text-gray-700" {...speech.readable(task.explanationSv, true)}>
          {task.explanationSv}
        </p>}
      </div>}
      <button type="button" disabled={feedback ? !reveal : selected.length === 0}
        onClick={feedback ? onNext : onSubmit}
        className="answer-submit-button ml-auto rounded-lg bg-blue-700 font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
        {feedback ? 'Nästa fråga' : 'Svara'}
      </button>
    </div>
    <div role="status">
      {geometryCompleted && <p className="mt-3 rounded-lg border border-green-300 bg-green-100 px-3 py-2 text-lg font-semibold text-green-900">
        <span aria-hidden="true">✓ </span>Nivå 2 klarad!
      </p>}
    </div>
  </section>
}
