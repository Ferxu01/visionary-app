import type { Group } from './group.model';
import type { Teacher, User } from './user.model';

export interface Test {
  id: string;
  title: string;
  section: string | null;
  numQuestions: number;
  teacherId: Teacher['id'];
  /** Fecha límite para realizarlo (`yyyy-MM-dd` o ISO). Cadena vacía: sin fecha límite. */
  date: string;
  /** Tiempo máximo de cada intento en minutos. `null`: sin límite de tiempo. */
  timeLimitMinutes: number | null;
  /** Si el alumno puede revisar las respuestas correctas al terminar un intento. */
  showCorrectAnswers: boolean;
  // creationDate: string;
}

export interface TestAssignment {
  id: string;
  testId: Test['id'];
  groupId: Group['id'];
  assignedAt: string;
}

export interface TestResult {
  id: string;
  assignmentId: TestAssignment['id'];
  userId: User['id'];
  testId: Test['id'];
  mark: number;
  wrongQuestions: number;
  notAnsweredQuestions: number;
  completionDate: string;
}

/** Respuesta de un alumno a una pregunta, tal y como se envía al registrar un intento. */
export interface TestResponseAnswer {
  idPregunta: string;
  selectedOptionKey: string;
  selectedOptionText: string;
}

/**
 * Fecha límite de un test como instante: el final del día indicado (hora local).
 * Devuelve `null` si el test no tiene fecha límite o no es válida.
 */
export function getTestDeadline(test: Pick<Test, 'date'>): Date | null {
  if (!test.date) return null;
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(test.date);
  const deadline = new Date(isDateOnly ? `${test.date}T23:59:59` : test.date);
  return Number.isNaN(deadline.getTime()) ? null : deadline;
}

/** Indica si ya ha pasado la fecha límite del test. */
export function isTestExpired(test: Pick<Test, 'date'>, now: Date = new Date()): boolean {
  const deadline = getTestDeadline(test);
  return deadline !== null && deadline.getTime() < now.getTime();
}
