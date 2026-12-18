import { describe, expect, it } from 'vitest'
import { parseQuestionFractions } from './questionFractions'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import QuestionText from '../components/QuestionText'

describe('question fraction notation', () => {
  it('shows shorthand and explicit fractions together in ordinary prose', () => {
    expect(parseQuestionFractions('Jämför 6//2 och \\frac{3}{4}.')).toEqual([
      'Jämför ', { numerator: '6', denominator: '2' }, ' och ',
      { numerator: '3', denominator: '4' }, '.'
    ])
  })

  it('preserves ordinary division, dates, links and incomplete notation', () => {
    for (const text of ['6/2', '26/10/2026', 'https://example.se/6//2',
      '6//', 'x6//2', '6//2x', '\\frac{6}{}', '\\frac{6}{2']) {
      expect(parseQuestionFractions(text)).toEqual([text])
    }
  })

  it('supports signed and decimal numbers, with spaces around the shorthand', () => {
    expect(parseQuestionFractions('−6,5 // 2 + -3//4')).toEqual([
      { numerator: '−6,5', denominator: '2' }, ' + ', { numerator: '-3', denominator: '4' }
    ])
  })

  it('formats fractions next to sentence punctuation', () => {
    expect(parseQuestionFractions('6//2, 3//4.')).toEqual([
      { numerator: '6', denominator: '2' }, ', ', { numerator: '3', denominator: '4' }, '.'
    ])
  })

  it('renders readable fraction labels and escapes authored text as text', () => {
    const html = renderToStaticMarkup(createElement(QuestionText, null, '<img src=x> \\frac{<b>6</b>}{2}'))
    expect(html).toContain('role="math"')
    expect(html).toContain('aria-label="&lt;b&gt;6&lt;/b&gt; genom 2"')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('<b>')
  })

  it('keeps simple expressions in explicit numerator and denominator intact', () => {
    expect(parseQuestionFractions('\\frac{ a + 1 }{ b − 2 }')).toEqual([
      { numerator: 'a + 1', denominator: 'b − 2' }
    ])
    expect(parseQuestionFractions('')).toEqual([])
  })
})

describe('school notation', () => {
  const html = (text, marked = false) => renderToStaticMarkup(createElement(QuestionText, { marked }, text))

  it('renders tenths, multiplication and grouped division', () => {
    const sum = html('3/10 + 4/10')
    expect(sum).toContain('3 genom 10')
    expect(sum).toContain('4 genom 10')
    const equation = html('(3 + 17) ÷ 4 + 6 × 3')
    expect(equation).toContain('3 + 17 genom 4')
    expect(equation).toContain(' + 6 · 3')
    expect(html('Räkna ut 1 / 0,5.')).toContain('1 genom 0,5')
    expect(html('1 / (1/3)')).toContain('1 genom 3')
  })

  it('keeps the marked numerator on the concept card', () => {
    expect(html('[5]/2 = 2,5', true)).toMatch(/<strong[^>]*>5<\/strong>/u)
    expect(html('9/[3] = 3', true)).toMatch(/<strong[^>]*>3<\/strong>/u)
  })

  it('leaves dates, links, units and incomplete fractions alone', () => {
    const text = '26/10/2026 https://example.se/6/2 4 km/h 5/'
    expect(html(text)).toBe(text)
  })
})
