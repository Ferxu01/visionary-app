import type { ProcessedQuestion } from './test-mode.model';
import {
  buildResponsePayload,
  calculateTestScore,
  countAnswered,
  getQuestionOutcome,
} from './test-scoring.util';

const QUESTIONS: ProcessedQuestion[] = [
  {
    id: 'q1',
    stem: 'V/F',
    kind: 'choice',
    options: [
      { key: 'a', text: 'Verdadero', labelKey: 'TRUE' },
      { key: 'b', text: 'Falso', labelKey: 'FALSE' },
    ],
    correctKey: 'a',
  },
  {
    id: 'q2',
    stem: 'Opción múltiple',
    kind: 'choice',
    options: [
      { key: 'a', text: 'Iris' },
      { key: 'b', text: 'Córnea' },
    ],
    correctKey: 'b',
  },
  {
    id: 'q3',
    stem: '3D',
    kind: 'model',
    modelType: 'Sagital',
    showPartNames: false,
    correctKey: 'retina',
  },
  {
    id: 'q4',
    stem: '3D',
    kind: 'model',
    modelType: 'Sin Corte',
    showPartNames: false,
    correctKey: 'iris',
  },
];

describe('test-scoring.util', () => {
  it('classifies each question as right, wrong or unanswered', () => {
    const answers = { q1: 'a', q2: 'a', q3: 'retina' };

    expect(getQuestionOutcome(QUESTIONS[0], answers)).toBe('right');
    expect(getQuestionOutcome(QUESTIONS[1], answers)).toBe('wrong');
    expect(getQuestionOutcome(QUESTIONS[2], answers)).toBe('right');
    expect(getQuestionOutcome(QUESTIONS[3], answers)).toBe('unanswered');
    expect(countAnswered(QUESTIONS, answers)).toBe(3);
  });

  it('scores over 10 without penalising wrong answers', () => {
    const score = calculateTestScore(QUESTIONS, { q1: 'a', q2: 'a', q3: 'retina' });

    expect(score).toEqual({
      mark: 5,
      rightAnsweredQuestions: 2,
      wrongAnsweredQuestions: 1,
      notAnsweredQuestions: 1,
    });
  });

  it('rounds the mark to two decimals and handles empty tests', () => {
    expect(calculateTestScore(QUESTIONS.slice(0, 3), { q1: 'a' }).mark).toBe(3.33);
    expect(calculateTestScore([], {}).mark).toBe(0);
  });

  it('builds the payload only with answered questions', () => {
    expect(buildResponsePayload(QUESTIONS, { q2: 'b', q4: 'pupila' })).toEqual([
      { idPregunta: 'q2', selectedOptionKey: 'b', selectedOptionText: 'Córnea' },
      { idPregunta: 'q4', selectedOptionKey: 'pupila', selectedOptionText: 'pupila' },
    ]);
  });
});
