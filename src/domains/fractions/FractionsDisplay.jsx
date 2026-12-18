import { useRef, useState } from 'react'
import QuestionText from '../../components/QuestionText'
import PracticeLayout, { PracticeStatus, PracticePrompt } from '../../components/student/practice/PracticeLayout'
import PracticeKeypad from '../../components/student/practice/PracticeKeypad'

// Fraction questions in the shared practice frame.
function FractionsDisplay({
  problem,
  feedback,
  inputValue,
  onInputChange,
  onSubmit,
  onNext,
  inputRef,
  workspace = {}
}) {
  const denominatorRef = useRef(null)
  const [selection, setSelection] = useState(null)
  const selected = selection?.problem === problem ? selection?.index ?? 0 : 0
  const setSelected = index => setSelection({ problem, index })
  if (!problem) return null

  const isAnswering = !feedback
  const text = String(problem.display?.text || '')
  const isSimplify = text.startsWith('Förenkla')
  const [top, bottom = ''] = String(inputValue || '').split('/')
  const canSubmit = /^-?\d+$/u.test(top) && (!bottom || Number(bottom) > 0)

  function update(numerator, denominator) {
    onInputChange(denominator ? numerator + '/' + denominator : numerator)
  }

  function focusPart(index) {
    setSelected(index)
    const field = index ? denominatorRef : inputRef
    field.current?.focus()
  }

  function change(index, raw) {
    const [digits, pasted, extra] = raw.replace(/[^0-9/-]/gu, '').split('/')
    if (extra !== undefined) return
    if (pasted !== undefined) {
      update(digits.replace(/(?!^)-/gu, ''), pasted.replace(/-/gu, ''))
      focusPart(1)
    } else if (index) update(top, digits.replace(/-/gu, ''))
    else update(digits.replace(/(?!^)-/gu, ''), bottom)
  }

  function onKey(key) {
    if (!isAnswering) return
    if (key === 'clear') { update('', ''); focusPart(0); return }
    if (key === '/' || key === '↓') { focusPart(1); return }
    const value = selected ? bottom : top
    if (key === 'backspace' && selected && !bottom) { focusPart(0); return }
    if (key === 'backspace') change(selected, value.slice(0, -1))
    else if (/^\d$/u.test(key) && value.length < 10) change(selected, value + key)
    focusPart(selected)
  }

  function field(index) {
    return <input ref={index ? denominatorRef : inputRef} type="text" inputMode="none" autoComplete="off"
      aria-label={index ? 'Nämnare, lämna tom för heltal' : 'Täljare eller heltal'}
      placeholder={index ? '' : '?'} value={index ? bottom : top} maxLength={10}
      className={'h-9 md:h-11 w-full rounded bg-gray-100 text-center text-3xl md:text-4xl leading-none focus:outline-none ' + (selected === index ? 'ring-2 ring-blue-500' : '')}
      onFocus={() => setSelected(index)} onChange={event => change(index, event.target.value)}
      onKeyDown={event => {
        if (event.key === 'Enter' && canSubmit) onSubmit()
        if (['/', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
          event.preventDefault()
          focusPart(event.key === 'ArrowUp' ? 0 : 1)
        }
      }} />
  }

  return <PracticeLayout {...workspace}
    label={isSimplify ? 'Förenkla bråket' : 'Beräkna'}
    primary={{ isAnswering, onClick: isAnswering ? onSubmit : onNext, disabled: isAnswering && !canSubmit }}
    question={<PracticePrompt>
      <QuestionText>{text.replace(/^Förenkla: /u, '')}</QuestionText>
    </PracticePrompt>}
    answer={<div className="flex h-[82px] md:h-[98px] w-32 md:text-4xl flex-col items-center justify-center">
      {isAnswering ? <>{field(0)}<span className="my-1 w-full border-b-2 border-current" />{field(1)}</>
        : <span className="practice-result text-green-600"><QuestionText>{problem.answer?.value}</QuestionText></span>}
    </div>}
    status={<PracticeStatus feedback={feedback} studentAnswer={<QuestionText>{feedback?.studentAnswer}</QuestionText>} />}
    keypad={<PracticeKeypad specials={['↓']} isAnswering={isAnswering} onKey={onKey}
      onPrimaryAction={isAnswering ? onSubmit : onNext} canSubmit={!isAnswering || canSubmit} />} />
}

export default FractionsDisplay
