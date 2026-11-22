import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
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
export function notBeforeTodayValidator(
  allowedDate: () => string = () => '',
  today: () => string = () => todayIsoDate(),
): ValidatorFn {
  return (control: AbstractControl<string | null>): ValidationErrors | null => {
    const value = control.value;
    if (!value || value === allowedDate()) return null;
    return value < today() ? { pastDate: true } : null;
  };
}

/** Las alternativas de una pregunta de opción múltiple deben ser distintas entre sí. */
export function distinctAnswersValidator(controlNames: readonly string[]): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const answers = controlNames
      .map((name) => group.get(name)?.value)
      .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
      .map((value) => value.trim().toLocaleLowerCase());
    return new Set(answers).size === answers.length ? null : { duplicatedAnswers: true };
  };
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
