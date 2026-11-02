import { computed, inject, Injectable } from '@angular/core';
import { ApiResponse, mapApiData } from '@core/models/http.model';
import { Test, TestAssignment, TestResult } from '@core/models/test.model';
import { PopulatedTestAssignment } from '@core/models/testAssignment.model';
import { User } from '@core/models/user.model';
import { CoreStateService } from './core-state.service';
import { TestsFacadeService } from './facade/tests.facade.service';
import { GroupsService } from './groups.service';
import { UserService } from './users.service';

@Injectable({ providedIn: 'root' })
export class TestsService {
  private readonly state = inject(CoreStateService);
  private readonly testsFacadeService = inject(TestsFacadeService);
  private readonly userService = inject(UserService);
  private readonly groupsService = inject(GroupsService);

  getTests(): ApiResponse<Test> {
    return mapApiData(this.state.tests());
  }

  getTest(id: Test['id']): Test | null {
    const tests = this.state.tests().find((t) => t.id === id);
    if (!tests) return null;
    return tests;
  }

  addTest(test: Test): void {
    this.state.updateStore('TEST', (tests) => [...tests, test]);
  }

  editTest(id: Test['id'], data: Partial<Test>): Test | null {
    this.state.updateStore('TEST', (tests) =>
      tests.map((t) => (t.id === id ? { ...t, ...data } : t)),
    );
    return this.getTest(id);
  }

  deleteTest(id: Test['id']): boolean {
    this.state.updateStore('TEST', (tests) => tests.filter((t) => t.id !== id));
    return true;
  }

  // ─── Assignments ─────────────────────────────────────────

  /**
   * Devuelve las asignaciones de los grupos a los que pertenece el usuario actual.
   */
  getAssignedTests(): ApiResponse<PopulatedTestAssignment> {
    const currentUserId = this.userService.currentUser().id;
    return mapApiData(this.testsFacadeService.getAssignedTests(currentUserId));
  }

  getAssignedTest(id: TestAssignment['id']): PopulatedTestAssignment | null {
    return this.testsFacadeService.getAssignedTest(id);
  }

  addAssignment(assignment: TestAssignment): void {
    this.state.updateStore('TEST_ASSIGNMENT', (assignments) => [...assignments, assignment]);
  }

  deleteAssignment(id: TestAssignment['id']): boolean {
    this.state.updateStore('TEST_RESULT', (results) =>
      results.filter((r) => r.assignmentId !== id),
    );
    this.state.updateStore('TEST_ASSIGNMENT', (assignments) =>
      assignments.filter((a) => a.id !== id),
    );
    return true;
  }

  getAssignmentsByTest(testId: Test['id']): TestAssignment[] {
    return this.state.testAssignments().filter((assignment) => assignment.testId === testId);
  }

  deleteAssignmentsByTest(testId: Test['id']): void {
    const assignmentsToDelete = this.getAssignmentsByTest(testId);
    assignmentsToDelete.forEach((assignment) => {
      this.deleteAssignment(assignment.id);
    });
  }

  // ─── Results ─────────────────────────────────────────────
  getResultsByAssignment(assignmentId: TestAssignment['id']): TestResult[] {
    return this.state.testResults().filter((r) => r.assignmentId === assignmentId);
  }

  getResultsByUser(userId: User['id']): TestResult[] {
    return this.state.testResults().filter((r) => r.userId === userId);
  }

  getResult(id: TestResult['id']): TestResult | null {
    return this.state.testResults().find((r) => r.id === id) ?? null;
  }

  addResult(result: TestResult): void {
    this.state.updateStore('TEST_RESULT', (results) => [...results, result]);
  }

  readonly resultsByAssignment = (assignmentId: TestAssignment['id']) =>
    computed(() => this.getResultsByAssignment(assignmentId));
}
