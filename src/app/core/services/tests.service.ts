import { computed, inject, Injectable } from '@angular/core';
import { ApiResponse, mapApiData } from '@core/models/http.model';
import { Test, TestAssignment, TestResult } from '@core/models/test.model';
import {
  AssignmentMarksEvolution,
  PopulatedTestAssignment,
  StudentAssignmentResult,
  StudentMarksEvolution,
} from '@core/models/testAssignment.model';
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

  /** Alumnos asignados a la asignación con el resumen de sus resultados. */
  getAssignmentStudentResults(id: TestAssignment['id']): ApiResponse<StudentAssignmentResult> {
    return mapApiData(this.testsFacadeService.getAssignmentStudentResults(id));
  }

  /** Evolución de las notas de cada alumno de la asignación, ordenadas por fecha. */
  getAssignmentMarksEvolution(id: TestAssignment['id']): ApiResponse<StudentMarksEvolution> {
    return mapApiData(this.testsFacadeService.getAssignmentMarksEvolution(id));
  }

  /** Evolución de las notas de un alumno en cada test que tiene asignado. */
  getStudentMarksEvolution(studentId: User['id']): ApiResponse<AssignmentMarksEvolution> {
    return mapApiData(this.testsFacadeService.getStudentMarksEvolution(studentId));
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

  // ─── Questions / Practice ────────────────────────────────

  /**
   * Obtiene un conjunto de preguntas aleatorias para el modo práctica.
   */
  getRandomQuestions(count: number) {
    const allQuestions = this.state.questions();
    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
    const selectedQuestions = shuffled.slice(0, count);
    return selectedQuestions;
  }

  getTestQuestions(testId: Test['id']) {
    const questions = this.state.questions();
    const testQuestions = questions.filter((q) => q.testId === testId);
    return testQuestions;
  }

  /**
   * Insertar las respuestas de un test de examen.
   */
  sendTestResponses(
    testId: Test['id'],
    payload: {
      mark: number;
      wrongAnsweredQuestions: number;
      notAnsweredQuestions: number;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      respuestas: any[];
    },
  ): void {
    const currentUserId = this.userService.currentUser().id;

    const assignment = this.state.testAssignments().find((a) => a.testId === testId);
    if (!assignment) return;

    const { mark, wrongAnsweredQuestions, notAnsweredQuestions } = payload;
    const newResult: TestResult = {
      id: crypto.randomUUID(),
      assignmentId: assignment.id,
      userId: currentUserId,
      testId,
      mark,
      wrongQuestions: wrongAnsweredQuestions,
      notAnsweredQuestions: notAnsweredQuestions,
      completionDate: new Date().toISOString(),
    };

    this.addResult(newResult);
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
