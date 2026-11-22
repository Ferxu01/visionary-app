import { type Question, QuestionType } from '@core/models/question.model';
import type { AnswerOption, ProcessedQuestion } from './test-mode.model';

const TRUE_LABEL = 'Verdadero';
const ASCII_LOWERCASE_A = 97;

/** Baraja una copia del array (Fisher-Yates). */
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function processQuestion(question: Question, random: () => number): ProcessedQuestion {
  const base = { id: question.id, stem: question.stem };

  switch (question.type) {
    case QuestionType.TRUE_FALSE: {
      const isTrue = question.rightAnswer.trim().toLowerCase() === TRUE_LABEL.toLowerCase();
      return {
        ...base,
        kind: 'choice',
        options: [
          { key: 'a', text: 'Verdadero', labelKey: 'TRUE' },
          { key: 'b', text: 'Falso', labelKey: 'FALSE' },
        ],
        correctKey: isTrue ? 'a' : 'b',
      };
    }

    case QuestionType.MULTIPLE_OPTION: {
      const rawOptions = [
        { text: question.rightAnswer, isCorrect: true },
        ...[question.wrongAnswer1, question.wrongAnswer2, question.wrongAnswer3]
          .filter((text): text is string => !!text?.trim())
          .map((text) => ({ text, isCorrect: false })),
      ];

      let correctKey = 'a';
      const options: AnswerOption[] = shuffle(rawOptions, random).map((option, index) => {
        const key = String.fromCharCode(ASCII_LOWERCASE_A + index);
        if (option.isCorrect) correctKey = key;
        return { key, text: option.text };
      });

      return { ...base, kind: 'choice', options, correctKey };
    }

    case QuestionType.MODEL_SELECTION:
      return {
        ...base,
        kind: 'model',
        modelType: question.modelType,
        // Ante un dato ausente, no se revelan los nombres.
        showPartNames: question.showPartNames === true,
        correctKey: question.rightAnswer,
      };
  }
}

/**
 * Prepara las preguntas para la interfaz: baraja las opciones de las de opción
 * múltiple y traduce las de Verdadero/Falso y de selección en el modelo 3D.
 * Una pregunta mal formada se sustituye por una sin opciones en lugar de romper el test.
 */
export function formatearPreguntas(
  questions: readonly Question[],
  random: () => number = Math.random,
): ProcessedQuestion[] {
  return questions.map((question, index) => {
    try {
      return processQuestion(question, random);
    } catch (error) {
      console.error(`Error procesando la pregunta con ID ${question?.id ?? index}:`, error);
      return {
        id: question?.id ?? `fallback-${index}`,
        stem: question?.stem ?? '',
        kind: 'choice',
        options: [],
        correctKey: '',
      };
    }
  });
}
