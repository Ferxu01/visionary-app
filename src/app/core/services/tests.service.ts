import { computed, inject, Injectable } from '@angular/core';
import type { Page, PageRequest } from '@core/models/pagination.model';
import type { Question } from '@core/models/question.model';
import {
  getTestDeadline,
  isTestExpired,
  type Test,
  type TestAssignment,
  type TestResponseAnswer,
  type TestResult,
} from '@core/models/test.model';
import {
  AssignedTestRow,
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
import { PermissionService } from './roles/permission.service';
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
const ASSIGNMENT_SEARCH_FIELDS: SearchFields<AssignedTestRow> = (assignment) => [
  assignment.test?.title,
  assignment.test?.section,
  assignment.group?.name,
];
const STUDENT_RESULT_SEARCH_FIELDS: SearchFields<StudentAssignmentResult> = ({ student }) => [
  `${student.nombre} ${student.apellidos}`,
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
  private readonly permissionService = inject(PermissionService);

  /** Plantillas que gestiona el usuario actual. */
  listTests(request: PageRequest): Page<Test> {
    const tests = this.state
      .tests()
      .filter((test) => this.permissionService.canOn('tests:manage', test.teacherId));
    return paginate(tests, request, TEST_SEARCH_FIELDS);
  }

  getTest(id: Test['id']): Test | null {
    const tests = this.state.tests().find((t) => t.id === id);
    if (!tests) return null;
    return tests;
  }

  /** El usuario que crea la plantilla es su propietario. */
  addTest(test: Test): void {
    if (!this.permissionService.can('tests:manage')) return;

    const teacherId = this.userService.currentUser().id;
    this.state.updateStore('TEST', (tests) => [...tests, { ...test, teacherId }]);
  }

  editTest(id: Test['id'], data: Partial<Omit<Test, 'id' | 'teacherId'>>): Test | null {
    if (!this.canManageTest(id)) return null;

    this.state.updateStore('TEST', (tests) =>
      tests.map((t) => (t.id === id ? { ...t, ...data, id, teacherId: t.teacherId } : t)),
    );
    return this.getTest(id);
  }

  /** Lo que se perderá además de la plantilla al borrarla. */
  getTestDeletionImpact(id: Test['id']): { assignments: number; results: number } {
    return {
      assignments: this.getAssignmentsByTest(id).length,
      results: this.state.testResults().filter((r) => r.testId === id).length,
    };
  }

  /**
   * Borra la plantilla con sus preguntas, asignaciones y resultados, incluidas las
   * asignaciones a grupos de otros profesores: todas dependen de la plantilla.
   */
  deleteTest(id: Test['id']): boolean {
    if (!this.canManageTest(id)) return false;

    this.state.updateStore('TEST_RESULT', (results) => results.filter((r) => r.testId !== id));
    this.state.updateStore('TEST_ASSIGNMENT', (assignments) =>
      assignments.filter((a) => a.testId !== id),
    );
    this.state.updateStore('QUESTION', (questions) => questions.filter((q) => q.testId !== id));
    this.state.updateStore('TEST', (tests) => tests.filter((t) => t.id !== id));
    return true;
  }

  // ─── Assignments ─────────────────────────────────────────

  /**
   * Devuelve las asignaciones de los grupos que el usuario imparte o en los que está como alumno.
   */
  listAssignedTests(request: PageRequest): Page<AssignedTestRow> {
    const currentUserId = this.userService.currentUser().id;
    const assignments = this.testsFacadeService
      .getAssignedTests()
      .filter(
        ({ group }) =>
          group &&
          (group.students.includes(currentUserId) ||
            this.permissionService.canOn('tests:assign', group.teacherId)),
      );
    const mine = this.getMyAssignments();
    const rows = assignments.map((populated): AssignedTestRow => {
      const { id: assignmentId, testId, groupId, assignedAt, test, group, stats } = populated;
      // Se copian solo estos campos: los resultados individuales no salen en la fila.
      const assignment = { id: assignmentId, testId, groupId, assignedAt, test, group };
      if (this.canViewResults(assignment.id)) return { ...assignment, stats, own: null };

      const own = mine.find(({ id }) => id === assignment.id);
      return {
        ...assignment,
        stats: null,
        own: own
          ? { attempts: own.attempts.length, bestMark: own.bestMark, status: own.status }
          : null,
      };
    });
    return paginate(rows, request, ASSIGNMENT_SEARCH_FIELDS);
  }

  /** Tests asignados al usuario actual con sus intentos, su mejor nota y su estado. */
  getMyAssignments(): AssignmentMarksEvolution[] {
    const currentUserId = this.userService.currentUser().id;
    return this.testsFacadeService.getStudentMarksEvolution(currentUserId);
  }

  getAssignedTest(id: TestAssignment['id']): PopulatedTestAssignment | null {
    const assignment = this.testsFacadeService.getAssignedTest(id);
    if (!assignment || this.canViewResults(id)) return assignment;
    // Sin permiso no se entregan los resultados del resto del grupo.
    return { ...assignment, results: [], stats: { attempts: 0, passedPercentage: null } };
  }

  /** Alumnos asignados a la asignación con el resumen de sus resultados. */
  getAssignmentStudentResults(id: TestAssignment['id']): StudentAssignmentResult[] {
    if (!this.canViewResults(id)) return [];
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
    if (!this.canViewResults(id)) return [];
    return this.testsFacadeService.getAssignmentMarksEvolution(id);
  }

  /**
   * Evolución de las notas de un alumno. De otro usuario solo se ven las de los grupos propios.
   */
  getStudentMarksEvolution(studentId: User['id']): AssignmentMarksEvolution[] {
    const evolution = this.testsFacadeService.getStudentMarksEvolution(studentId);
    if (studentId === this.userService.currentUser().id) return evolution;
    return evolution.filter(
      ({ group }) => group && this.permissionService.canOn('tests:viewResults', group.teacherId),
    );
  }

  /** Requiere poder asignar tests y ser propietario del grupo y de la plantilla. */
  addAssignment(assignment: TestAssignment): void {
    const test = this.getTest(assignment.testId);
    if (!this.canAssignToGroup(assignment.groupId)) return;
    if (!test || !this.permissionService.owns(test.teacherId)) return;

    this.state.updateStore('TEST_ASSIGNMENT', (assignments) => [...assignments, assignment]);
  }

  deleteAssignment(id: TestAssignment['id']): boolean {
    const assignment = this.state.testAssignments().find((a) => a.id === id);
    if (!assignment || !this.canAssignToGroup(assignment.groupId)) return false;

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

  // ─── Questions / Practice ────────────────────────────────

  /**
   * Obtiene un conjunto de preguntas aleatorias para el modo práctica.
   * Si se indica una sección, solo se eligen preguntas de tests de esa sección.
   */
  getRandomQuestions(count: number, section: Test['section'] = null): Question[] {
    return shuffle(this.getPracticeQuestions(section)).slice(0, count);
  }

  /**
   * Preguntas disponibles para practicar, opcionalmente filtradas por sección. Las de un examen
   * asignado al usuario solo entran cuando ha vencido y el profesor permite revisarlo.
   */
  getPracticeQuestions(section: Test['section'] = null): Question[] {
    const hidden = this.getHiddenFromPracticeTestIds();
    const questions = this.state.questions().filter((question) => !hidden.has(question.testId));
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
    const testIdsWithQuestions = new Set(this.getPracticeQuestions().map((q) => q.testId));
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
   * Registra un intento de examen del usuario actual en una asignación. El intento tiene que
   * haber empezado antes de la fecha límite: el cronómetro lo entrega al llegar a ella.
   */
  sendTestResponses(
    assignmentId: TestAssignment['id'],
    payload: {
      startedAt: number;
      mark: number;
      wrongAnsweredQuestions: number;
      notAnsweredQuestions: number;
      respuestas: readonly TestResponseAnswer[];
    },
  ): TestResult | null {
    const currentUserId = this.userService.currentUser().id;

    const assignment = this.state.testAssignments().find((a) => a.id === assignmentId);
    if (!assignment) return null;
    if (!this.groupsService.getGroup(assignment.groupId)?.students.includes(currentUserId)) {
      return null;
    }

    const test = this.getTest(assignment.testId);
    const deadline = test && getTestDeadline(test);
    if (deadline && payload.startedAt > deadline.getTime()) return null;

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

  private getHiddenFromPracticeTestIds(): Set<Test['id']> {
    const userId = this.userService.currentUser().id;
    return new Set(
      this.testsFacadeService
        .getAssignedTests()
        .filter(
          ({ group, test }) =>
            group?.students.includes(userId) &&
            test &&
            (!test.showCorrectAnswers || !isTestExpired(test)),
        )
        .map(({ testId }) => testId),
    );
  }

  // ─── Permissions ─────────────────────────────────────────
  private canManageTest(id: Test['id']): boolean {
    const test = this.getTest(id);
    return !!test && this.permissionService.canOn('tests:manage', test.teacherId);
  }

  private canAssignToGroup(groupId: TestAssignment['groupId']): boolean {
    const group = this.groupsService.getGroup(groupId);
    return !!group && this.permissionService.canOn('tests:assign', group.teacherId);
  }

  private canViewResults(id: TestAssignment['id']): boolean {
    const group = this.testsFacadeService.getAssignedTest(id)?.group;
    return !!group && this.permissionService.canOn('tests:viewResults', group.teacherId);
  }
}
