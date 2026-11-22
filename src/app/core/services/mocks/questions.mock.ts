import { Question, QuestionType } from '@core/models/question.model';
import { cycle, range } from './mock-utils';
import { GENERATED_TEST_QUESTIONS } from './tests.mock';

export const MOCK_QUESTIONS: Question[] = [
  {
    id: 'q1',
    testId: 't1',
    teacherId: 'u1',
    stem: 'El fémur es el hueso más largo y pesado del cuerpo humano.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Verdadero',
    wrongAnswer1: 'Falso',
  },
  {
    id: 'q2',
    testId: 't1',
    teacherId: 'u1',
    stem: 'El corazón humano cuenta con cuatro cavidades principales.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Verdadero',
    wrongAnswer1: 'Falso',
  },
  {
    id: 'q3',
    testId: 't1',
    teacherId: 'u1',
    stem: '¿Cuál de las siguientes estructuras forma parte del sistema nervioso central?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Médula espinal',
    wrongAnswer1: 'Nervio ciático',
    wrongAnswer2: 'Plexo braquial',
    wrongAnswer3: 'Ganglio linfático',
  },
  {
    id: 'q4',
    testId: 't2',
    teacherId: 'u1',
    stem: '¿Qué lóbulo del cerebro se encarga principalmente del procesamiento visual?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Lóbulo occipital',
    wrongAnswer1: 'Lóbulo frontal',
    wrongAnswer2: 'Lóbulo parietal',
    wrongAnswer3: 'Lóbulo temporal',
  },
  {
    id: 'q5',
    testId: 't2',
    teacherId: 'u2',
    stem: 'Selecciona la estructura correspondiente a la córnea en el modelo 3D del ojo.',
    type: QuestionType.MODEL_SELECTION,
    rightAnswer: 'cornea',
    modelType: 'Sin Corte',
    showPartNames: false,
  },
  {
    id: 'q6',
    testId: 't2',
    teacherId: 'u2',
    stem: 'Identifica el nervio óptico en el corte sagital del ojo.',
    type: QuestionType.MODEL_SELECTION,
    rightAnswer: 'nerviooptico',
    modelType: 'Sagital',
    showPartNames: false,
  },
  {
    id: 'q7',
    testId: 't1',
    teacherId: 'u1',
    stem: 'Selecciona en el modelo la lente biconvexa que enfoca la luz sobre la retina.',
    type: QuestionType.MODEL_SELECTION,
    rightAnswer: 'cristalino',
    modelType: 'Sagital',
    // Pregunta por la función, no por el nombre: se pueden mostrar los nombres.
    showPartNames: true,
  },
  {
    id: 'q8',
    testId: 't1',
    teacherId: 'u1',
    stem: '¿Qué estructura regula la cantidad de luz que entra en el ojo?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Iris',
    wrongAnswer1: 'Córnea',
    wrongAnswer2: 'Esclera',
    wrongAnswer3: 'Coroides',
  },
];

/* ─── Preguntas de los tests generados (t4…t25, ver `tests.mock.ts`) ──────── */

/** `Omit` distributivo: conserva los campos propios de cada tipo de pregunta. */
type GeneratedQuestion = Question extends infer Q
  ? Q extends unknown
    ? Omit<Q, 'id' | 'testId' | 'teacherId'>
    : never
  : never;

const QUESTION_POOL: GeneratedQuestion[] = [
  {
    stem: 'La córnea es la principal lente refractiva del ojo.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Verdadero',
    wrongAnswer1: 'Falso',
  },
  {
    stem: '¿Qué células de la retina son responsables de la visión en color?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Conos',
    wrongAnswer1: 'Bastones',
    wrongAnswer2: 'Células ganglionares',
    wrongAnswer3: 'Células de Müller',
  },
  {
    stem: 'El humor vítreo se renueva continuamente a lo largo de la vida.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Falso',
    wrongAnswer1: 'Verdadero',
  },
  {
    stem: '¿Qué músculo extraocular está inervado por el nervio troclear (IV par)?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Oblicuo superior',
    wrongAnswer1: 'Recto lateral',
    wrongAnswer2: 'Recto medial',
    wrongAnswer3: 'Oblicuo inferior',
  },
  {
    stem: 'La fóvea es la zona de la retina con mayor agudeza visual.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Verdadero',
    wrongAnswer1: 'Falso',
  },
  {
    stem: '¿Dónde se produce el humor acuoso?',
    type: QuestionType.MULTIPLE_OPTION,
    rightAnswer: 'Cuerpo ciliar',
    wrongAnswer1: 'Iris',
    wrongAnswer2: 'Coroides',
    wrongAnswer3: 'Cristalino',
  },
  {
    stem: 'El punto ciego corresponde a la salida del nervio óptico.',
    type: QuestionType.TRUE_FALSE,
    rightAnswer: 'Verdadero',
    wrongAnswer1: 'Falso',
  },
];

MOCK_QUESTIONS.push(
  ...range(4, 25).flatMap((n) =>
    range(0, GENERATED_TEST_QUESTIONS - 1).map(
      (i): Question =>
        ({
          ...cycle(QUESTION_POOL, n + i),
          id: `q-t${n}-${i + 1}`,
          testId: `t${n}`,
          teacherId: 'u1',
        }) as Question,
    ),
  ),
);
