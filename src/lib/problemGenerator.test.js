import { describe, it, expect } from 'vitest'
import { divisionTemplates } from '../data/templates/divisionTemplates'
import { subtractionTemplates } from '../data/templates/subtractionTemplates'
import { generateProblem } from './problemGenerator'
import { generateWithProblemGuardian } from '../domains/contracts'

function inRange(value, min, max) {
  return value >= min && value <= max
}

describe('problemGenerator exact division', () => {
  it('includes beginner division levels 1 and 2', () => {
    const levels = divisionTemplates
      .map(item => Number(item?.difficulty?.conceptual_level || 0))
      .filter(level => Number.isInteger(level) && level > 0)

    expect(levels.includes(1)).toBe(true)
    expect(levels.includes(2)).toBe(true)
  })

  // De svaraste divisionsmallarna. Tva- och tresiffriga namnare togs bort
  // 2026-11-29; hogsta svarighet ar nu ensiffrig namnare eller en tiopotens.
  const templateIds = [
    'div_4d_1d_easy',
    'div_by_ten',
    'div_4d_1d_full',
    'div_by_hundred',
    'div_by_thousand'
  ]

  for (const templateId of templateIds) {
    it(`generates non-fallback exact tasks for ${templateId}`, () => {
      const template = divisionTemplates.find(item => item.id === templateId)
      expect(template).toBeTruthy()

      const { constraints } = template.generator
      for (let i = 0; i < 80; i++) {
        const problem = generateProblem(template, 300)

        expect(problem.id.includes('_fallback_')).toBe(false)
        expect(Number.isInteger(problem.values.a)).toBe(true)
        expect(Number.isInteger(problem.values.b)).toBe(true)
        expect(problem.values.b).not.toBe(0)
        expect(problem.values.a % problem.values.b).toBe(0)
        expect(problem.result).toBe(problem.values.a / problem.values.b)

        expect(inRange(problem.values.a, constraints.a.min, constraints.a.max)).toBe(true)
        expect(inRange(problem.values.b, constraints.b.min, constraints.b.max)).toBe(true)
        expect(inRange(problem.result, constraints.result.min, constraints.result.max)).toBe(true)
      }
    })
  }
})

describe('problemGenerator decimal evidence', () => {
  it('marks decimal templates as hidden positions-value evidence', () => {
    const template = subtractionTemplates.find(item => item.id === 'sub_dec_1dp_1dp_no_borrow')
    const problem = generateProblem(template)

    expect(problem.metadata.evidenceSkill).toBe('positions_decimal')
    expect(problem.metadata.evidenceLevel).toBe(1)
    expect(problem.metadata.evidenceTags).toEqual(['positions_decimal'])
  })

  it('marks a constraint fallback as invalid knowledge evidence', () => {
    const template = subtractionTemplates.find(item => item.id === 'sub_dec_1dp_1dp_no_borrow')
    const problem = generateProblem(template, 0)

    expect(problem.id).toContain('_fallback_')
    expect(problem.metadata.evidenceClass).toBe('invalid')
  })

  it('never lets a constraint fallback pass the display guardian', () => {
    const template = subtractionTemplates.find(item => item.id === 'sub_dec_1dp_1dp_no_borrow')
    expect(() => generateWithProblemGuardian(
      () => generateProblem(template, 0),
      { domain: 'arithmetic', skill: 'subtraction', level: template.difficulty.conceptual_level },
      2
    )).toThrow('Problem guardian rejected 2 candidates')
  })
})
