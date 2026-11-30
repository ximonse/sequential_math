/**
 * Division Templates - Graderad progression
 *
 * Fokus:
 * - Exakt division utan rest (MVP)
 * - Talstorlek 1d -> 3d
 * - Enkel till mer blandad tabellfakta
 */

export const divisionTemplates = [
  {
    id: 'div_1d_1d_intro',
    type: 'division',
    grade: 4,
    difficulty: {
      conceptual_level: 1,
      cognitive_load: { working_memory: 1, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 1, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 4, max: 16 },
        b: { min: 2, max: 4 },
        result: { min: 2, max: 4 }
      }
    },
    metadata: { estimated_time: 10, description: 'Divisionstabeller intro' }
  },
  {
    id: 'div_1d_1d_foundation',
    type: 'division',
    grade: 4,
    difficulty: {
      conceptual_level: 2,
      cognitive_load: { working_memory: 1, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 1, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 6, max: 30 },
        b: { min: 2, max: 6 },
        result: { min: 2, max: 6 }
      }
    },
    metadata: { estimated_time: 12, description: 'Divisionstabeller grund' }
  },
  {
    id: 'div_1d_1d_easy',
    type: 'division',
    grade: 4,
    difficulty: {
      conceptual_level: 3,
      cognitive_load: { working_memory: 1, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 1, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 4, max: 36 },
        b: { min: 2, max: 6 },
        result: { min: 2, max: 9 }
      }
    },
    metadata: { estimated_time: 14, description: 'Enkel exakt division' }
  },
  {
    id: 'div_2d_1d_basic',
    type: 'division',
    grade: 4,
    difficulty: {
      conceptual_level: 4,
      cognitive_load: { working_memory: 2, steps_required: 2, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 2, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 12, max: 81 },
        b: { min: 2, max: 9 },
        result: { min: 2, max: 40 }
      }
    },
    metadata: { estimated_time: 18, description: '2-siffrig delat med 1-siffrig' }
  },
  {
    id: 'div_2d_1d_full',
    type: 'division',
    grade: 4,
    difficulty: {
      conceptual_level: 5,
      cognitive_load: { working_memory: 2, steps_required: 2, intermediate_values: 1 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 2, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 18, max: 99 },
        b: { min: 2, max: 9 },
        result: { min: 2, max: 49 }
      }
    },
    metadata: { estimated_time: 22, description: '2-siffrig division full' }
  },
  {
    id: 'div_3d_1d_easy',
    type: 'division',
    grade: 5,
    difficulty: {
      conceptual_level: 6,
      cognitive_load: { working_memory: 2, steps_required: 3, intermediate_values: 1 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 3, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 100, max: 360 },
        b: { min: 2, max: 6 },
        result: { min: 12, max: 180 }
      }
    },
    metadata: { estimated_time: 24, description: '3-siffrig delat med liten divisor' }
  },
  {
    id: 'div_3d_1d_full',
    type: 'division',
    grade: 5,
    difficulty: {
      conceptual_level: 7,
      cognitive_load: { working_memory: 3, steps_required: 3, intermediate_values: 1 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 3, b_digits: 1 }
    },
    generator: {
      constraints: {
        a: { min: 108, max: 999 },
        b: { min: 2, max: 9 },
        result: { min: 12, max: 499 }
      }
    },
    metadata: { estimated_time: 28, description: '3-siffrig delat med 1-siffrig' }
  },
  // Simon 2026-11-29: division gar inte hogre an ensiffrig namnare. Tiopotenserna
  // 10, 100 och 1000 ar utspridda mellan dem sa trappan fortsatter stiga i taljaren
  // utan att namnaren vaxer. Aldre svar pa niva 8-12 motsvarar darfor inte langre
  // dagens innehall; Simon har godtagit det eftersom sa fa elever natt dit.
  {
    id: 'div_4d_1d_easy',
    type: 'division',
    grade: 5,
    difficulty: {
      conceptual_level: 8,
      cognitive_load: { working_memory: 3, steps_required: 4, intermediate_values: 2 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 4, b_digits: 1 }
    },
    generator: {
      constraints: { a: { min: 1008, max: 4999 }, b: { min: 2, max: 9 }, result: { min: 112, max: 2499 } }
    },
    metadata: { estimated_time: 34, description: '4-siffrig delat med 1-siffrig' }
  },
  {
    id: 'div_by_ten',
    type: 'division',
    grade: 5,
    difficulty: {
      conceptual_level: 9,
      cognitive_load: { working_memory: 2, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 4, b_digits: 2 }
    },
    generator: {
      constraints: { a: { min: 120, max: 9990 }, b: { min: 10, max: 10 }, result: { min: 12, max: 999 } }
    },
    metadata: { estimated_time: 18, description: 'Delat med 10' }
  },
  {
    id: 'div_4d_1d_full',
    type: 'division',
    grade: 6,
    difficulty: {
      conceptual_level: 10,
      cognitive_load: { working_memory: 4, steps_required: 4, intermediate_values: 3 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 4, b_digits: 1 }
    },
    generator: {
      constraints: { a: { min: 5004, max: 9999 }, b: { min: 3, max: 9 }, result: { min: 556, max: 3333 } }
    },
    metadata: { estimated_time: 40, description: '4-siffrig delat med 1-siffrig, stora tal' }
  },
  {
    id: 'div_by_hundred',
    type: 'division',
    grade: 6,
    difficulty: {
      conceptual_level: 11,
      cognitive_load: { working_memory: 2, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 5, b_digits: 3 }
    },
    generator: {
      constraints: { a: { min: 1200, max: 99900 }, b: { min: 100, max: 100 }, result: { min: 12, max: 999 } }
    },
    metadata: { estimated_time: 20, description: 'Delat med 100' }
  },
  {
    id: 'div_by_thousand',
    type: 'division',
    grade: 6,
    difficulty: {
      conceptual_level: 12,
      cognitive_load: { working_memory: 2, steps_required: 1, intermediate_values: 0 },
      procedural: { num_terms: 2, exact_division: true, mixed_digits: false },
      magnitude: { a_digits: 6, b_digits: 4 }
    },
    generator: {
      constraints: { a: { min: 12000, max: 999000 }, b: { min: 1000, max: 1000 }, result: { min: 12, max: 999 } }
    },
    metadata: { estimated_time: 22, description: 'Delat med 1000' }
  }
]
