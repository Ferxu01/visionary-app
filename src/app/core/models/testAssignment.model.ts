import type { Group } from '@core/models/group.model';
import type { Student } from '@core/models/user.model';
import type { Test, TestAssignment, TestResult } from '@core/models/test.model';

export interface TestAssignmentStats {
  attempts: number;
  passedPercentage: number;
}

export interface PopulatedTestAssignment extends TestAssignment {
  test: Test | null;
  group: Group | null;
  results: TestResult[];
  stats: TestAssignmentStats;
}

export type StudentResultStatus = 'pending' | 'passed' | 'failed';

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
