import type { ModelType } from '@core/three-engine/three-engine.model';

/** Fases de un intento: información previa, en curso y resultados. */
export type TestWorkflowState = 'WAITING' | 'IN_PROGRESS' | 'COMPLETED';

/** Opción de respuesta. `labelKey` se usa cuando el texto es traducible (Verdadero/Falso). */
export interface AnswerOption {
  key: string;
  text: string;
  labelKey?: string;
}

interface BaseProcessedQuestion {
  id: string;
  stem: string;
  /** Clave de la opción correcta o, en preguntas 3D, id de la parte correcta. */
  correctKey: string;
}

export interface ChoiceQuestion extends BaseProcessedQuestion {
  kind: 'choice';
  options: readonly AnswerOption[];
}

export interface ModelSelectionQuestion extends BaseProcessedQuestion {
  kind: 'model';
  modelType: ModelType;
  /** Si se muestran los nombres de las estructuras mientras se responde. */
  showPartNames: boolean;
}

/** Pregunta lista para mostrarse: opciones barajadas o modelo 3D en el que responder. */
export type ProcessedQuestion = ChoiceQuestion | ModelSelectionQuestion;

/** Respuestas de un intento: id de la pregunta → clave elegida (o id de la parte). */
export type TestAnswers = Readonly<Record<string, string>>;

/** Puntuación de un intento sobre 10. */
export interface TestScore {
  mark: number;
  rightAnsweredQuestions: number;
  wrongAnsweredQuestions: number;
  notAnsweredQuestions: number;
}

/** Modo del test: el examen se registra; la práctica corrige cada pregunta al momento. */
export type TestRunMode = 'exam' | 'practice';

/** Intento finalizado (por el alumno o por agotarse el tiempo). */
export interface TestSubmission {
  answers: TestAnswers;
  durationSeconds: number;
  timedOut: boolean;
}

/** Estado de un test asignado para el alumno. `expired`: sin intentos y fuera de plazo. */
export type AssignmentCardStatus = 'pending' | 'passed' | 'failed' | 'expired';

/** Datos de la tarjeta de un test asignado en el listado. */
export interface AssignmentCardView {
  /** Id de la asignación. */
  id: string;
  title: string;
  groupName: string | null;
  section: string | null;
  questionsCount: number;
  timeLimitMinutes: number | null;
  deadline: Date | null;
  isExpired: boolean;
  /** Días que quedan hasta la fecha límite (0 = hoy); `null` si no tiene o ya pasó. */
  daysLeft: number | null;
  attempts: number;
  bestMark: number | null;
  status: AssignmentCardStatus;
}
