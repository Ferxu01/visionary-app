import type { Group } from '@core/models/group.model';
import type { Student } from '@core/models/user.model';
import type { Test, TestAssignment, TestResult } from '@core/models/test.model';

export interface TestAssignmentStats {
  attempts: number;
  /** Alumnos aprobados sobre los que lo han realizado; `null` si nadie lo ha hecho. */
  passedPercentage: number | null;
}

export interface PopulatedTestAssignment extends TestAssignment {
  test: Test | null;
  group: Group | null;
  results: TestResult[];
  stats: TestAssignmentStats;
}

export type StudentResultStatus = 'pending' | 'passed' | 'failed';

/** Fila de «Tests asignados»: nunca lleva los resultados individuales. */
export interface AssignedTestRow extends TestAssignment {
  test: Test | null;
  group: Group | null;
  /** Estadísticas del grupo; `null` si el usuario no puede ver sus resultados. */
  stats: TestAssignmentStats | null;
  /** Resultados propios; `null` si el usuario ve las estadísticas del grupo. */
  own: (Pick<AssignmentMarksEvolution, 'bestMark' | 'status'> & { attempts: number }) | null;
}

/** Resumen de los intentos de un alumno en una asignación de test. */
export interface StudentAssignmentResult {
  /** Id del alumno (permite el `track` estable de la tabla). */
  id: Student['id'];
  student: Student;
  attempts: number;
  bestMark: number | null;
  lastCompletionDate: TestResult['completionDate'] | null;
  status: StudentResultStatus;
}

/** Un intento de un alumno, con su nota y fecha de realización. */
export interface MarkAttempt {
  id: TestResult['id'];
  mark: TestResult['mark'];
  completionDate: TestResult['completionDate'];
}

/** Evolución de las notas de un alumno en una asignación, ordenada por fecha. */
export interface StudentMarksEvolution {
  /** Id del alumno (permite el `track` estable). */
  id: Student['id'];
  student: Student;
  attempts: readonly MarkAttempt[];
}

/** Evolución de las notas de un alumno en uno de los tests que tiene asignados. */
export interface AssignmentMarksEvolution {
  /** Id de la asignación (permite el `track` estable). */
  id: TestAssignment['id'];
  test: Test | null;
  group: Group | null;
  attempts: readonly MarkAttempt[];
  bestMark: number | null;
  status: StudentResultStatus;
}

/** Una línea de la gráfica de evolución de notas: sus intentos ordenados por fecha. */
export interface MarksEvolutionSeries {
  /** Identifica la línea y fija su color aunque cambie el filtro. */
  id: string;
  name: string;
  attempts: readonly MarkAttempt[];
}
