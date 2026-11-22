import type { Group } from '@core/models/group.model';
import { type Question, QuestionType } from '@core/models/question.model';
import type { TestAssignment } from '@core/models/test.model';

/** Fecha local de hoy en formato `yyyy-MM-dd`, el que usa `<input type="date">`. */
export function todayIsoDate(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * La fecha límite no puede ser anterior a hoy. Vacía significa «sin fecha límite».
 * `allowedDate` permite conservar la fecha ya guardada al editar aunque haya pasado.
 */
export function isPastDate(value: string, allowedDate: string, today: string): boolean {
  if (!value || value === allowedDate) return false;
  return value < today;
}

/** Texto vacío o formado solo por espacios. */
export function isBlank(value: string): boolean {
  return value.trim() === '';
}

/**
 * Las alternativas de una pregunta de opción múltiple deben ser distintas entre sí
 * (sin distinguir mayúsculas ni espacios). Las vacías se ignoran: ya las marca `required`.
 */
export function hasDuplicatedAnswers(answers: readonly string[]): boolean {
  const filled = answers
    .filter((answer) => !isBlank(answer))
    .map((answer) => answer.trim().toLocaleLowerCase());
  return new Set(filled).size !== filled.length;
}

/** Indica si una lista de errores de Signal Forms contiene alguno del tipo indicado. */
export function hasErrorKind(errors: readonly { readonly kind: string }[], kind: string): boolean {
  return errors.some((error) => error.kind === kind);
}

/** Clave de traducción para mostrar una respuesta de Verdadero/Falso guardada como literal. */
export function trueFalseLabelKey(answer: string): string {
  return answer === 'Falso' ? 'FALSE' : 'TRUE';
}

/** Cambios de asignación necesarios para pasar de las asignaciones actuales a los grupos elegidos. */
export interface AssignmentChanges {
  readonly groupIdsToAssign: Group['id'][];
  readonly assignmentsToRemove: TestAssignment[];
}

/**
 * Compara las asignaciones guardadas con los grupos seleccionados. Las asignaciones que se
 * mantienen no se tocan, para no perder sus resultados (`TestResult.assignmentId`).
 */
export function diffAssignments(
  currentAssignments: readonly TestAssignment[],
  selectedGroupIds: readonly Group['id'][],
): AssignmentChanges {
  const selected = new Set(selectedGroupIds);
  const assigned = new Set(currentAssignments.map((assignment) => assignment.groupId));
  return {
    groupIdsToAssign: [...selected].filter((groupId) => !assigned.has(groupId)),
    assignmentsToRemove: currentAssignments.filter(
      (assignment) => !selected.has(assignment.groupId),
    ),
  };
}

/** Huella estable de las preguntas para detectar cambios (contenido y orden). */
export function questionsFingerprint(questions: readonly Question[]): string {
  return JSON.stringify(questions.map((question) => ({ ...question, testId: '', teacherId: '' })));
}

/** Huella de los grupos seleccionados, independiente del orden. */
export function groupIdsFingerprint(groupIds: readonly Group['id'][]): string {
  return [...groupIds].sort().join('|');
}

/** Mueve un elemento a otra posición devolviendo un array nuevo. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

/** Número de preguntas de cada tipo, para el resumen final. */
export function countQuestionsByType(questions: readonly Question[]): Record<QuestionType, number> {
  const counts: Record<QuestionType, number> = {
    [QuestionType.TRUE_FALSE]: 0,
    [QuestionType.MULTIPLE_OPTION]: 0,
    [QuestionType.MODEL_SELECTION]: 0,
  };
  questions.forEach((question) => counts[question.type]++);
  return counts;
}
