import { inject, Injectable } from '@angular/core';
import { TestAssignment, TestResult } from '@core/models/test.model';
import { PopulatedTestAssignment, TestAssignmentStats } from '@core/models/testAssignment.model';
import { User } from '@core/models/user.model';
import { CoreStateService } from '../core-state.service';

const PASSING_MARK = 5;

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

  // ------------ PRIVATE HELPERS ------------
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
