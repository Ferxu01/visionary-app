import { Test, TestAssignment, TestResult } from '@core/models/test.model';
import { MOCK_GROUPS } from './groups.mock';
import { cycle, letter, range, seededRandom } from './mock-utils';

export const MOCK_TESTS: Test[] = [
  {
    id: 't1',
    title: 'Test A - Anatomía 3D',
    section: 'Section Ankle 1',
    numQuestions: 10,
    teacherId: 'u2',
    date: '2026-12-20',
    timeLimitMinutes: 15,
    showCorrectAnswers: true,
  },
  {
    id: 't2',
    title: 'Test B - Radiología',
    section: 'Diagnóstico por Imagen',
    numQuestions: 15,
    teacherId: 'u3',
    date: '',
    timeLimitMinutes: null,
    showCorrectAnswers: false,
  },
  {
    id: 't3',
    title: 'Test C - Neurocirugía',
    section: 'Neurología Avanzada',
    numQuestions: 10,
    teacherId: 'u1',
    date: '2026-10-31',
    timeLimitMinutes: 20,
    showCorrectAnswers: true,
  },
];

export const MOCK_TESTS_ASSIGNMENTS: TestAssignment[] = [
  { id: 'a1', testId: 't1', groupId: 'g1', assignedAt: '2025-01-15T10:00:00Z' },
  { id: 'a2', testId: 't2', groupId: 'g1', assignedAt: '2025-01-16T09:00:00Z' },
  { id: 'a3', testId: 't3', groupId: 'g2', assignedAt: '2025-01-20T08:30:00Z' },
];

export const MOCK_TESTS_RESULTS: TestResult[] = [
  {
    id: 'r1',
    assignmentId: 'a1',
    userId: 'u1',
    testId: 't1',
    mark: 8.5,
    wrongQuestions: 1,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-15T11:30:00Z',
  },
  {
    id: 'r2',
    assignmentId: 'a1',
    userId: 'u2',
    testId: 't1',
    mark: 6.0,
    wrongQuestions: 3,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-15T12:00:00Z',
  },
  {
    id: 'r3',
    assignmentId: 'a1',
    userId: 'u1',
    testId: 't1',
    mark: 9.0,
    wrongQuestions: 1,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-22T10:15:00Z',
  },
  {
    id: 'r4',
    assignmentId: 'a1',
    userId: 'u1',
    testId: 't1',
    mark: 9.5,
    wrongQuestions: 0,
    notAnsweredQuestions: 1,
    completionDate: '2025-02-03T09:40:00Z',
  },
  {
    id: 'r5',
    assignmentId: 'a1',
    userId: 'u2',
    testId: 't1',
    mark: 7.0,
    wrongQuestions: 2,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-20T17:05:00Z',
  },
  {
    id: 'r6',
    assignmentId: 'a1',
    userId: 'u2',
    testId: 't1',
    mark: 7.5,
    wrongQuestions: 2,
    notAnsweredQuestions: 0,
    completionDate: '2025-02-01T12:30:00Z',
  },
  {
    id: 'r7',
    assignmentId: 'a1',
    userId: 'u4',
    testId: 't1',
    mark: 3.5,
    wrongQuestions: 5,
    notAnsweredQuestions: 2,
    completionDate: '2025-01-16T16:20:00Z',
  },
  {
    id: 'r8',
    assignmentId: 'a1',
    userId: 'u4',
    testId: 't1',
    mark: 5.0,
    wrongQuestions: 4,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-23T18:00:00Z',
  },
  {
    id: 'r9',
    assignmentId: 'a1',
    userId: 'u4',
    testId: 't1',
    mark: 6.5,
    wrongQuestions: 3,
    notAnsweredQuestions: 0,
    completionDate: '2025-02-02T11:10:00Z',
  },
  {
    id: 'r10',
    assignmentId: 'a1',
    userId: 'u5',
    testId: 't1',
    mark: 4.0,
    wrongQuestions: 5,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-17T09:30:00Z',
  },
  {
    id: 'r11',
    assignmentId: 'a1',
    userId: 'u5',
    testId: 't1',
    mark: 6.5,
    wrongQuestions: 3,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-27T13:45:00Z',
  },
  {
    id: 'r12',
    assignmentId: 'a2',
    userId: 'u2',
    testId: 't2',
    mark: 5.5,
    wrongQuestions: 6,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-18T10:00:00Z',
  },
  {
    id: 'r13',
    assignmentId: 'a2',
    userId: 'u2',
    testId: 't2',
    mark: 6.8,
    wrongQuestions: 4,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-29T16:20:00Z',
  },
  {
    id: 'r14',
    assignmentId: 'a3',
    userId: 'u2',
    testId: 't3',
    mark: 4.0,
    wrongQuestions: 5,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-21T12:10:00Z',
  },
  {
    id: 'r15',
    assignmentId: 'a3',
    userId: 'u2',
    testId: 't3',
    mark: 5.5,
    wrongQuestions: 4,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-30T09:45:00Z',
  },
  {
    id: 'r16',
    assignmentId: 'a3',
    userId: 'u2',
    testId: 't3',
    mark: 7.0,
    wrongQuestions: 3,
    notAnsweredQuestions: 0,
    completionDate: '2025-02-05T11:30:00Z',
  },
  {
    id: 'r17',
    assignmentId: 'a2',
    userId: 'u4',
    testId: 't2',
    mark: 6.0,
    wrongQuestions: 5,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-24T15:00:00Z',
  },
  {
    id: 'r18',
    assignmentId: 'a3',
    userId: 'u3',
    testId: 't3',
    mark: 8.0,
    wrongQuestions: 2,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-22T10:30:00Z',
  },
];

/* ─── Datos generados para probar la paginación y la búsqueda ─────────────── */

const TOPICS = [
  'Córnea y Cristalino',
  'Retina',
  'Nervio Óptico',
  'Músculos Extraoculares',
  'Úvea',
  'Vías Visuales',
  'Párpados y Vías Lagrimales',
  'Refracción',
  'Glaucoma',
  'Cámara Anterior',
  'Esclera',
];
const SECTIONS = [
  'Anatomía Ocular',
  'Óptica Fisiológica',
  'Patología Ocular',
  'Neurooftalmología',
  null,
];
/** Mezcla fechas pasadas, futuras y sin fecha para tener tests pendientes y cerrados. */
const DEADLINES = ['2026-12-15', '2026-11-30', '', '2026-11-10', '2027-01-20', '2026-10-05'];
const TIME_LIMITS = [null, 10, 15, 20, 30];

/** Número de preguntas de cada test generado (ver `questions.mock.ts`). */
export const GENERATED_TEST_QUESTIONS = 3;

// Tests D…Y (t4…t25).
const generatedTestIds = range(4, 25);
MOCK_TESTS.push(
  ...generatedTestIds.map((n): Test => ({
    id: `t${n}`,
    title: `Test ${letter(n - 1)} - ${cycle(TOPICS, n)}`,
    section: cycle(SECTIONS, n),
    numQuestions: GENERATED_TEST_QUESTIONS,
    teacherId: 'u1',
    date: cycle(DEADLINES, n),
    timeLimitMinutes: cycle(TIME_LIMITS, n),
    showCorrectAnswers: n % 2 === 0,
  })),
);

// Cada test se asigna a un grupo del usuario demo (g1…g3) y uno de cada tres, además, a otro grupo.
MOCK_TESTS_ASSIGNMENTS.push(
  ...generatedTestIds.flatMap((n): TestAssignment[] => {
    const day = String((n % 28) + 1).padStart(2, '0');
    const main: TestAssignment = {
      id: `a${n}`,
      testId: `t${n}`,
      groupId: cycle(['g1', 'g2', 'g3'], n),
      assignedAt: `2026-10-${day}T09:00:00Z`,
    };
    if (n % 3 !== 0) return [main];
    return [main, { ...main, id: `a${n}b`, groupId: `g${n}` }];
  }),
);

const random = seededRandom(1977);

function generatedResult(
  assignment: TestAssignment,
  userId: string,
  numQuestions: number,
  index: number,
): TestResult {
  const wrongQuestions = Math.floor(random() * (numQuestions + 1));
  const notAnsweredQuestions = wrongQuestions < numQuestions && random() < 0.3 ? 1 : 0;
  const right = numQuestions - wrongQuestions - notAnsweredQuestions;
  const day = String(1 + Math.floor(random() * 20)).padStart(2, '0');
  return {
    id: `r-${assignment.id}-${userId}-${index}`,
    assignmentId: assignment.id,
    userId,
    testId: assignment.testId,
    mark: Math.round((right / numQuestions) * 100) / 10,
    wrongQuestions,
    notAnsweredQuestions,
    completionDate: `2026-11-${day}T${String(9 + (index % 8)).padStart(2, '0')}:30:00Z`,
  };
}

// Alrededor del 70 % de los alumnos de cada grupo hace el test, a veces más de una vez;
// el resto aparece como pendiente. El usuario demo completa uno de cada tres.
MOCK_TESTS_RESULTS.push(
  ...MOCK_TESTS_ASSIGNMENTS.flatMap((assignment) => {
    const isGenerated = !['a1', 'a2', 'a3'].includes(assignment.id);
    const group = MOCK_GROUPS.find((g) => g.id === assignment.groupId);
    const numQuestions = isGenerated ? GENERATED_TEST_QUESTIONS : 10;

    return (group?.students ?? [])
      .filter((userId) => {
        if (userId === 'u1') return isGenerated && random() < 0.35;
        // En a1…a3 solo se generan resultados para los alumnos añadidos (u6…).
        if (!isGenerated) return Number(userId.slice(1)) >= 6 && random() < 0.7;
        return random() < 0.7;
      })
      .flatMap((userId) =>
        range(1, random() < 0.25 ? 2 : 1).map((attempt) =>
          generatedResult(assignment, userId, numQuestions, attempt),
        ),
      );
  }),
);
