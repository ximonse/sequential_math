import { useEffect, useState } from 'react'

const CORRECTION_DELAY_MS = 420

export function useAnswerReveal(result) {
  const [revealedResult, setRevealedResult] = useState(null)

  useEffect(() => {
    if (!result || result.correct) return undefined
    const timer = window.setTimeout(() => setRevealedResult(result), CORRECTION_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [result])

  return Boolean(result && (result.correct || revealedResult === result))
}

// Picking some but not all of the right figures is not a wrong answer: every
// figure the pupil picked belongs to the concept. Keep those three apart, so the
// pupil is never told that an incomplete answer was right.
export function answerOutcome(selected, correctIds) {
  const picked = selected.filter(id => correctIds.includes(id))
  if (!picked.length || picked.length !== selected.length) return 'incorrect'
  return picked.length === correctIds.length ? 'correct' : 'incomplete'
}

export function choiceFeedback(id, selected, correctIds, reveal) {
  const correct = correctIds.includes(id)
  if (selected.includes(id)) return correct ? 'correct' : 'incorrect'
  if (!reveal) return undefined
  if (answerOutcome(selected, correctIds) !== 'incomplete') return correct ? 'correct' : undefined
  // An incomplete answer dims what does not belong, so the figure the pupil picked
  // and the one she missed are left standing together and can be compared. The
  // missed one is not ticked, since she did not pick it, and not red, since it is
  // not a mistake she made.
  return correct ? 'missed' : 'dimmed'
}
