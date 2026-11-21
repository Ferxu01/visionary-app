import { inject, Injectable } from '@angular/core';
import { TestAssignment, TestResult } from '@core/models/test.model';
import {
  AssignmentMarksEvolution,
  PopulatedTestAssignment,
  StudentAssignmentResult,
  StudentMarksEvolution,
  StudentResultStatus,
  TestAssignmentStats,
} from '@core/models/testAssignment.model';
import { User } from '@core/models/user.model';
import { CoreStateService } from '../core-state.service';

export const PASSING_MARK = 5;

/**
 * Capa de lectura con populate. Depende SOLO de CoreStateService,
 * nunca de los servicios de entidad, así no puede haber ciclos.
 */
@Injectable({ providedIn: 'root' })
export class TestsFacadeService {
  private readonly state = inject(CoreStateService);

  /** Asignaciones de los grupos a los que pertenece el usuario, ya pobladas. */
  getAssignedTests(userId: User['id']): PopulatedTestAssignment[] {
    const userGroupIds = this.getGroupIdsByUser(userId);

    return this.state
      .testAssignments()
      .filter((assignment) => userGroupIds.includes(assignment.groupId))
      .map((assignment) => this.populateAssignment(assignment));
  }

  getAssignedTest(id: TestAssignment['id']): PopulatedTestAssignment | null {
    const assignment = this.state.testAssignments().find((a) => a.id === id);
    return assignment ? this.populateAssignment(assignment) : null;
  }

  /**
   * Alumnos del grupo de la asignación con el resumen de sus intentos.
   * Incluye a los alumnos que todavía no lo han realizado (estado `pending`).
   */
  getAssignmentStudentResults(id: TestAssignment['id']): StudentAssignmentResult[] {
    const assignment = this.state.testAssignments().find((a) => a.id === id);
    if (!assignment) return [];

    const group = this.state.groups().find((g) => g.id === assignment.groupId);
    if (!group) return [];

    const results = this.state.testResults().filter((r) => r.assignmentId === id);

    return this.state
      .users()
      .filter((user) => group.students.includes(user.id))
      .map((student) => {
        const studentResults = results.filter((r) => r.userId === student.id);
        const bestMark = studentResults.length
          ? Math.max(...studentResults.map((r) => r.mark))
          : null;
        const lastCompletionDate = studentResults.reduce<string | null>(
          (latest, r) => (latest && latest > r.completionDate ? latest : r.completionDate),
          null,
        );

        return {
          id: student.id,
          student,
          attempts: studentResults.length,
          bestMark,
          lastCompletionDate,
          status: this.getStatus(bestMark),
        };
      });
  }

  /**
   * Notas de cada alumno del grupo de la asignación, ordenadas por fecha de realización.
   * Los alumnos sin intentos se incluyen con `attempts` vacío.
   */
  getAssignmentMarksEvolution(id: TestAssignment['id']): StudentMarksEvolution[] {
    const assignment = this.state.testAssignments().find((a) => a.id === id);
    if (!assignment) return [];

    const group = this.state.groups().find((g) => g.id === assignment.groupId);
    if (!group) return [];

    const results = this.state
      .testResults()
      .filter((r) => r.assignmentId === id)
      .sort((a, b) => a.completionDate.localeCompare(b.completionDate));

    return this.state
      .users()
      .filter((user) => group.students.includes(user.id))
      .map((student) => ({
        id: student.id,
        student,
        attempts: results
          .filter((r) => r.userId === student.id)
          .map(({ id, mark, completionDate }) => ({ id, mark, completionDate })),
      }));
  }

  /**
   * Notas de un alumno en cada test asignado a sus grupos, ordenadas por fecha de realización.
   * Los tests que todavía no ha realizado se incluyen con `attempts` vacío.
   */
  getStudentMarksEvolution(studentId: User['id']): AssignmentMarksEvolution[] {
    const userGroupIds = this.getGroupIdsByUser(studentId);
    const studentResults = this.state
      .testResults()
      .filter((r) => r.userId === studentId)
      .sort((a, b) => a.completionDate.localeCompare(b.completionDate));

    return this.state
      .testAssignments()
      .filter((assignment) => userGroupIds.includes(assignment.groupId))
      .map((assignment) => {
        const attempts = studentResults
          .filter((r) => r.assignmentId === assignment.id)
          .map(({ id, mark, completionDate }) => ({ id, mark, completionDate }));
        const bestMark = attempts.length ? Math.max(...attempts.map((a) => a.mark)) : null;

        return {
          id: assignment.id,
          test: this.state.tests().find((t) => t.id === assignment.testId) ?? null,
          group: this.state.groups().find((g) => g.id === assignment.groupId) ?? null,
          attempts,
          bestMark,
          status: this.getStatus(bestMark),
        };
      });
  }

  // ------------ PRIVATE HELPERS ------------
  private getStatus(bestMark: number | null): StudentResultStatus {
    if (bestMark === null) return 'pending';
    return bestMark >= PASSING_MARK ? 'passed' : 'failed';
  }

  private getGroupIdsByUser(userId: User['id']): string[] {
    return this.state
      .groups()
      .filter((group) => group.students.includes(userId))
      .map((group) => group.id);
  }

  private populateAssignment(assignment: TestAssignment): PopulatedTestAssignment {
    const results = this.state
      .testResults()
      .filter((result) => result.assignmentId === assignment.id);

    return {
      ...assignment,
      test: this.state.tests().find((t) => t.id === assignment.testId) ?? null,
      group: this.state.groups().find((g) => g.id === assignment.groupId) ?? null,
      results,
      stats: this.calculateStats(results),
    };
  }

  private calculateStats(results: TestResult[]): TestAssignmentStats {
    const attempts = results.length;
    if (attempts === 0) return { attempts, passedPercentage: 0 };

    const passedCount = results.filter((result) => result.mark >= PASSING_MARK).length;
    return { attempts, passedPercentage: Math.round((passedCount / attempts) * 100) };
  }
}
