import { describe, expect, it } from 'vitest'
import { conceptAnswerResult, conceptDecks, exerciseTask, validConceptActivity } from './conceptPractice.js'

const choiceExercises = Object.values(conceptDecks)
  .flatMap(deck => deck.exercises.filter(exercise => exercise.task).map(exercise => [deck, exercise]))

describe('option order in Öva begreppen', () => {
  it('has choice exercises to check', () => {
    expect(choiceExercises.length).toBeGreaterThan(0)
  })

  // The bank lists the correct option first. A pupil who always picks the first one would
  // score full marks, and the result would say nothing about what they understand.
  it('does not leave the correct option in a fixed place', () => {
    for (const [deck, exercise] of choiceExercises) {
      const places = new Set()
      for (let draw = 0; draw < 200; draw += 1) {
        const task = exerciseTask(exercise)
        places.add(task.options.findIndex(option => task.correctOptionIds.includes(option.id)))
      }
      expect(places.size, `${deck.id}/${exercise.id} kept the correct option in one place`).toBeGreaterThan(1)
    }
  })

  it('keeps every option, exactly once', () => {
    for (const [, exercise] of choiceExercises) {
      const task = exerciseTask(exercise, () => 0.5)
      const ids = options => options.map(option => option.id).sort()
      expect(ids(task.options)).toEqual(ids(exercise.task.options))
      expect(task.correctOptionIds).toEqual(exercise.task.correctOptionIds)
    }
  })

  // Shuffling must not touch what is stored or how it is marked: both go by option id.
  it('leaves validation and marking unchanged whatever the order', () => {
    for (const [deck, exercise] of choiceExercises) {
      const answer = exercise.task.correctOptionIds
      expect(conceptAnswerResult(exercise, answer)).toBe(true)
      expect(validConceptActivity({ kind: 'answer', deckId: deck.id, deckVersion: deck.version, runId: 'run1',
        assignmentId: '', timestamp: 1, exerciseId: exercise.id, answer })).toBe(true)
    }
  })
})
