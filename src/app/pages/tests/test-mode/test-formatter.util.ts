import { Question, QuestionType } from '@core/models/question.model';

export interface ProcessedQuestion {
  id: string;
  stem: string;
  answers: Record<string, string>;
  correctKey: string;
}

const TRUE_LABEL = 'Verdadero';
const FALSE_LABEL = 'Falso';
const ASCII_LOWERCASE_A = 97;

/**
 * Determina si una pregunta es de tipo Verdadero/Falso basándose en su estructura.
 */
function isTrueFalseQuestion(question: Question): boolean {
  return question.type === QuestionType.TRUE_FALSE;
}

/**
 * Procesa las opciones y respuestas para preguntas de tipo Verdadero/Falso.
 */
function processTrueFalseAnswers(question: Question): {
  answers: Record<string, string>;
  correctKey: string;
} {
  const answers: Record<string, string> = {
    a: TRUE_LABEL,
    b: FALSE_LABEL,
  };

  const isTrueAnswer = question.rightAnswer.trim().toLowerCase() === TRUE_LABEL.toLowerCase();
  const correctKey = isTrueAnswer ? 'a' : 'b';

  return { answers, correctKey };
}

/**
 * Baraja aleatoriamente y procesa las opciones para preguntas de opción múltiple o selección.
 */
function processMultipleChoiceAnswers(question: Question): {
  answers: Record<string, string>;
  correctKey: string;
} {
  // Construimos un array plano con las respuestas correctas e incorrectas definidas en el modelo Question
  const rawOptions = [
    { text: question.rightAnswer, isCorrect: true },
    ...('wrongAnswer1' in question && question.wrongAnswer1
      ? [{ text: question.wrongAnswer1, isCorrect: false }]
      : []),
    ...('wrongAnswer2' in question && question.wrongAnswer2
      ? [{ text: question.wrongAnswer2, isCorrect: false }]
      : []),
    ...('wrongAnswer3' in question && question.wrongAnswer3
      ? [{ text: question.wrongAnswer3, isCorrect: false }]
      : []),
  ];

  const answers: Record<string, string> = {};
  let correctKey = 'a';

  const shuffledOptions = [...rawOptions].sort(() => Math.random() - 0.5);

  shuffledOptions.forEach((option, index) => {
    const key = String.fromCharCode(ASCII_LOWERCASE_A + index);
    answers[key] = option.text;
    if (option.isCorrect) {
      correctKey = key;
    }
  });

  return { answers, correctKey };
}

/**
 * Procesa una pregunta individual del sistema transformándola en un formato listo para la UI.
 */
function processSingleQuestion(question: Question): ProcessedQuestion {
  if (!question) {
    throw new Error('El objeto Question proporcionado es nulo o indefinido.');
  }

  const mappingResult = isTrueFalseQuestion(question)
    ? processTrueFalseAnswers(question)
    : processMultipleChoiceAnswers(question);

  return {
    id: question.id,
    stem: question.stem,
    answers: mappingResult.answers,
    correctKey: mappingResult.correctKey,
  };
}

/**
 * Formatea un listado de preguntas globales de forma segura y tolerante a fallos.
 */
export function formatearPreguntas(questions: Question[]): ProcessedQuestion[] {
  if (!Array.isArray(questions)) {
    console.error('formatearPreguntas: El parámetro recibido no es un array válido.', questions);
    return [];
  }

  return questions.map((question, index) => {
    try {
      return processSingleQuestion(question);
    } catch (error) {
      console.error(`Error procesando la pregunta con ID ${question?.id ?? index}:`, error);
      // Fallback robusto para evitar que una pregunta rota colapse el test en pantalla
      return {
        id: question?.id ?? `fallback-${index}`,
        stem: question?.stem ?? 'Pregunta con formato inválido',
        answers: {},
        correctKey: 'a',
      };
    }
  });
}
