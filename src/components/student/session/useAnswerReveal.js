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
  if (!reveal || !correct) return undefined
  // A missed right figure gets a mark of its own, so the pupil can see which one
  // belonged too and compare it with the one she picked. Not a tick: she did not
  // pick it. Not red: it is not a mistake she made.
  return answerOutcome(selected, correctIds) === 'incomplete' ? 'missed' : 'correct'
}
