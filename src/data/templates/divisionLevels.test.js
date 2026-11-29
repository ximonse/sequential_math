import { describe, it, expect } from 'vitest'
import { generateByDifficultyWithOptions } from '../../lib/problemGenerator.js'
// Simon 2026-11-29: division gar inte hogre an ensiffrig namnare. Tiopotenserna
// 10, 100 och 1000 far forekomma, inget daremellan.
describe('division: hogsta svarighet ar ensiffrig namnare', () => {
  for (const level of [8, 9, 10, 11, 12]) {
    it('nivå ' + level + ' har ensiffrig nämnare eller tiopotens, och går jämnt ut', () => {
      const seen = new Set()
      for (let i = 0; i < 60; i++) {
        const p = generateByDifficultyWithOptions(level, { allowedTypes: ['division'] })
        const b = p?.values?.b
        const a = p?.values?.a
        expect(b, 'nämnare saknas').toBeDefined()
        const ok = (b >= 2 && b <= 9) || [10, 100, 1000].includes(b)
        expect(ok, `nivå ${level} gav nämnare ${b}`).toBe(true)
        expect(a % b, `${a} / ${b} går inte jämnt ut`).toBe(0)
        seen.add(b)
      }
    })
  }
})
