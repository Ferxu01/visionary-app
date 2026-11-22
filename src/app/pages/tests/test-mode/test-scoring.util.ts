import type { TestResponseAnswer } from '@core/models/test.model';
import type { ProcessedQuestion, TestAnswers, TestScore } from './test-mode.model';

const MAX_SCORE = 10;

export type QuestionOutcome = 'right' | 'wrong' | 'unanswered';

export function getQuestionOutcome(
  question: ProcessedQuestion,
  answers: TestAnswers,
): QuestionOutcome {
  const answer = answers[question.id];
  if (answer === undefined) return 'unanswered';
  return answer === question.correctKey ? 'right' : 'wrong';
}

export function countAnswered(
  questions: readonly ProcessedQuestion[],
  answers: TestAnswers,
): number {
  return questions.filter((question) => answers[question.id] !== undefined).length;
}

/** Nota sobre 10 (redondeada a 2 decimales) y recuento de aciertos, fallos y en blanco. */
export function calculateTestScore(
  questions: readonly ProcessedQuestion[],
  answers: TestAnswers,
): TestScore {
  const outcomes = questions.map((question) => getQuestionOutcome(question, answers));
  const right = outcomes.filter((outcome) => outcome === 'right').length;
  const wrong = outcomes.filter((outcome) => outcome === 'wrong').length;
  const rawMark = questions.length ? (right / questions.length) * MAX_SCORE : 0;

  return {
    mark: Math.round(rawMark * 100) / 100,
    rightAnsweredQuestions: right,
    wrongAnsweredQuestions: wrong,
    notAnsweredQuestions: questions.length - right - wrong,
  };
}

/** Texto de la respuesta elegida: opción de la lista o id de la parte del modelo. */
export function getAnswerText(question: ProcessedQuestion, key: string): string {
  if (question.kind === 'model') return key;
  return question.options.find((option) => option.key === key)?.text ?? '';
}

/** Respuestas en el formato con el que se registra un intento. */
export function buildResponsePayload(
  questions: readonly ProcessedQuestion[],
  answers: TestAnswers,
): TestResponseAnswer[] {
  return questions.flatMap((question) => {
    const key = answers[question.id];
    if (key === undefined) return [];
    return [
      {
        idPregunta: question.id,
        selectedOptionKey: key,
        selectedOptionText: getAnswerText(question, key),
      },
    ];
  });
}
