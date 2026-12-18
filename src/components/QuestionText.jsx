import { parseQuestionFractions, schoolNotation } from '../lib/questionFractions'
import './questionText.css'

// Concept cards mark one operand with brackets, even inside a fraction.
export default function QuestionText({ children, marked = false }) {
  const render = value => marked ? value.split(/(\[[^\]]+\])/gu).map((part, i) =>
    part.startsWith('[') ? <strong key={i} className="rounded bg-blue-100 px-0.5 text-blue-950">{part.slice(1, -1)}</strong> : part) : value
  const source = marked ? String(children).replace(/(\[\d+\]|\d+)\/(\[\d+\]|\d+)/gu, '\\frac{$1}{$2}') : children
  return parseQuestionFractions(schoolNotation(source)).map((part, index) => typeof part === 'string' ? render(part)
    : <span key={index} className="question-fraction" role="math" aria-label={`${part.numerator} genom ${part.denominator}`}>
      <span aria-hidden="true" className="question-fraction__numerator">{render(part.numerator)}</span>
      <span aria-hidden="true" className="question-fraction__denominator">{/^\d+\/\d+$/u.test(part.denominator) ? <QuestionText>{part.denominator}</QuestionText> : render(part.denominator)}</span>
    </span>)
}
