import { computed, inject, Injectable } from '@angular/core';
import type { Page, PageRequest } from '@core/models/pagination.model';
import type { Question } from '@core/models/question.model';
import type { Test, TestAssignment, TestResponseAnswer, TestResult } from '@core/models/test.model';
import {
  AssignmentMarksEvolution,
  PopulatedTestAssignment,
  StudentAssignmentResult,
  StudentMarksEvolution,
} from '@core/models/testAssignment.model';
import { User } from '@core/models/user.model';
import { paginate, type SearchFields } from '@core/utils/pagination.util';
import { CoreStateService } from './core-state.service';
import { TestsFacadeService } from './facade/tests.facade.service';
import { GroupsService } from './groups.service';
import { UserService } from './users.service';

/** Baraja una copia del array (Fisher-Yates), sin sesgo entre posiciones. */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const TEST_SEARCH_FIELDS: SearchFields<Test> = (test) => [test.title, test.section];
const ASSIGNMENT_SEARCH_FIELDS: SearchFields<PopulatedTestAssignment> = (assignment) => [
  assignment.test?.title,
  assignment.test?.section,
  assignment.group?.name,
];
const STUDENT_RESULT_SEARCH_FIELDS: SearchFields<StudentAssignmentResult> = ({ student }) => [
  student.nombre,
  student.apellidos,
  student.correo,
];

@Injectable({ providedIn: 'root' })
export class TestsService {
  private readonly state = inject(CoreStateService);
  private readonly testsFacadeService = inject(TestsFacadeService);
  private readonly userService = inject(UserService);
  private readonly groupsService = inject(GroupsService);

  listTests(request: PageRequest): Page<Test> {
    return paginate(this.state.tests(), request, TEST_SEARCH_FIELDS);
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
  listAssignedTests(request: PageRequest): Page<PopulatedTestAssignment> {
    const currentUserId = this.userService.currentUser().id;
    return paginate(
      this.testsFacadeService.getAssignedTests(currentUserId),
      request,
      ASSIGNMENT_SEARCH_FIELDS,
    );
  }

  /** Tests asignados al usuario actual con sus intentos, su mejor nota y su estado. */
  getMyAssignments(): AssignmentMarksEvolution[] {
    const currentUserId = this.userService.currentUser().id;
    return this.testsFacadeService.getStudentMarksEvolution(currentUserId);
  }

  getAssignedTest(id: TestAssignment['id']): PopulatedTestAssignment | null {
    return this.testsFacadeService.getAssignedTest(id);
  }

  /** Alumnos asignados a la asignación con el resumen de sus resultados. */
  getAssignmentStudentResults(id: TestAssignment['id']): StudentAssignmentResult[] {
    return this.testsFacadeService.getAssignmentStudentResults(id);
  }

  listAssignmentStudentResults(
    id: TestAssignment['id'],
    request: PageRequest,
  ): Page<StudentAssignmentResult> {
    return paginate(this.getAssignmentStudentResults(id), request, STUDENT_RESULT_SEARCH_FIELDS);
  }

  /** Evolución de las notas de cada alumno de la asignación, ordenadas por fecha. */
  getAssignmentMarksEvolution(id: TestAssignment['id']): StudentMarksEvolution[] {
    return this.testsFacadeService.getAssignmentMarksEvolution(id);
  }

  /** Evolución de las notas de un alumno en cada test que tiene asignado. */
  getStudentMarksEvolution(studentId: User['id']): AssignmentMarksEvolution[] {
    return this.testsFacadeService.getStudentMarksEvolution(studentId);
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
   * Si se indica una sección, solo se eligen preguntas de tests de esa sección.
   */
  getRandomQuestions(count: number, section: Test['section'] = null): Question[] {
    return shuffle(this.getPracticeQuestions(section)).slice(0, count);
  }

  /** Preguntas disponibles para practicar, opcionalmente filtradas por sección. */
  getPracticeQuestions(section: Test['section'] = null): Question[] {
    const questions = this.state.questions();
    if (!section) return questions;

    const testIds = new Set(
      this.state
        .tests()
        .filter((test) => test.section === section)
        .map((test) => test.id),
    );
    return questions.filter((question) => testIds.has(question.testId));
  }

  /** Secciones de los tests que tienen al menos una pregunta, ordenadas alfabéticamente. */
  getPracticeSections(): string[] {
    const testIdsWithQuestions = new Set(this.state.questions().map((q) => q.testId));
    const sections = this.state
      .tests()
      .filter((test) => testIdsWithQuestions.has(test.id) && test.section)
      .map((test) => test.section ?? '');
    return [...new Set(sections)].sort((a, b) => a.localeCompare(b));
  }

  getTestQuestions(testId: Test['id']): Question[] {
    return this.state.questions().filter((q) => q.testId === testId);
  }

  /**
   * Registra un intento de examen del usuario actual en una asignación.
   */
  sendTestResponses(
    assignmentId: TestAssignment['id'],
    payload: {
      mark: number;
      wrongAnsweredQuestions: number;
      notAnsweredQuestions: number;
      respuestas: readonly TestResponseAnswer[];
    },
  ): TestResult | null {
    const currentUserId = this.userService.currentUser().id;

    const assignment = this.state.testAssignments().find((a) => a.id === assignmentId);
    if (!assignment) return null;

    const { mark, wrongAnsweredQuestions, notAnsweredQuestions } = payload;
    const newResult: TestResult = {
      id: crypto.randomUUID(),
      assignmentId: assignment.id,
      userId: currentUserId,
      testId: assignment.testId,
      mark,
      wrongQuestions: wrongAnsweredQuestions,
      notAnsweredQuestions: notAnsweredQuestions,
      completionDate: new Date().toISOString(),
    };

    this.addResult(newResult);
    return newResult;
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
