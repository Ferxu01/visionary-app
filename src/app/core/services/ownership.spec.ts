import { TestBed } from '@angular/core/testing';
import type { PageRequest } from '@core/models/pagination.model';
import { setCurrentUserRole } from '@core/testing/set-current-user-role';
import { CoreStateService } from './core-state.service';
import { GroupsService } from './groups.service';
import { TestsService } from './tests.service';
import { UserService } from './users.service';

const FIRST_PAGE: PageRequest = { pageIndex: 0, pageSize: 50, query: '' };

describe('resource ownership', () => {
  let state: CoreStateService;
  let groups: GroupsService;
  let tests: TestsService;

  beforeEach(() => {
    state = TestBed.inject(CoreStateService);
    groups = TestBed.inject(GroupsService);
    tests = TestBed.inject(TestsService);
    // g1 y t1 pasan a ser de otro profesor.
    state.updateStore('GROUP', (all) =>
      all.map((group) => (group.id === 'g1' ? { ...group, teacherId: 'other' } : group)),
    );
    state.updateStore('TEST', (all) =>
      all.map((test) => (test.id === 't1' ? { ...test, teacherId: 'other' } : test)),
    );
  });

  it('hides and protects the resources of another teacher', () => {
    setCurrentUserRole('Teacher');

    expect(groups.listGroups(FIRST_PAGE).items.map(({ id }) => id)).not.toContain('g1');
    expect(tests.listTests(FIRST_PAGE).items.map(({ id }) => id)).not.toContain('t1');
    expect(tests.getAssignmentStudentResults('a1')).toEqual([]);
    expect(groups.deleteGroup('g1')).toBe(false);
    expect(tests.deleteTest('t1')).toBe(false);
    expect(tests.deleteAssignment('a1')).toBe(false);
  });

  it('lets an admin manage the resources of any teacher', () => {
    setCurrentUserRole('Admin');

    expect(groups.listGroups(FIRST_PAGE).items.map(({ id }) => id)).toContain('g1');
    expect(groups.deleteGroup('g1')).toBe(true);
  });

  it('makes the creator the teacher of a new group', () => {
    setCurrentUserRole('Teacher');

    groups.addGroup({ id: 'new', name: 'Nuevo', subject: 'Retina', students: [] });

    expect(groups.getGroup('new')?.teacherId).toBe('u1');
  });

  it('lets only an admin choose the teacher of a group', () => {
    state.updateStore('USER', (users) =>
      users.map((user) => (user.id === 'u2' ? { ...user, rol: 'Teacher' } : user)),
    );

    setCurrentUserRole('Teacher');
    groups.editGroup('g2', { teacherId: 'u2' });
    expect(groups.getGroup('g2')?.teacherId).toBe('u1');

    setCurrentUserRole('Admin');
    groups.editGroup('g2', { teacherId: 'u3' });
    expect(groups.getGroup('g2')?.teacherId).toBe('u1');

    groups.editGroup('g2', { teacherId: 'u2' });
    expect(groups.getGroup('g2')?.teacherId).toBe('u2');
  });

  it('deletes a template with everything that depends on it', () => {
    setCurrentUserRole('Admin');
    expect(tests.getTestDeletionImpact('t1').results).toBeGreaterThan(0);

    expect(tests.deleteTest('t1')).toBe(true);

    expect(tests.getTestDeletionImpact('t1')).toEqual({ assignments: 0, results: 0 });
    expect(state.questions().some((question) => question.testId === 't1')).toBe(false);
  });

  it('gives a student only their own results and no classmate emails', () => {
    setCurrentUserRole('Student');
    // u1 pasa a ser alumno de g2 para la prueba.
    state.updateStore('GROUP', (all) =>
      all.map((group) =>
        group.id === 'g2' ? { ...group, teacherId: 'other', students: ['u1', 'u3'] } : group,
      ),
    );

    const rows = tests.listAssignedTests(FIRST_PAGE).items;
    const members = groups.listAssignedStudents('g2', FIRST_PAGE).items;

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.stats === null && !('results' in row))).toBe(true);
    expect(tests.getAssignedTest('a3')?.results).toEqual([]);
    expect(members.length).toBe(2);
    expect(members.every((member) => !('correo' in member))).toBe(true);
  });

  it('deletes a group with its assignments and results', () => {
    setCurrentUserRole('Admin');
    const assignmentIds = state
      .testAssignments()
      .filter((assignment) => assignment.groupId === 'g1')
      .map((assignment) => assignment.id);
    expect(groups.getGroupDeletionImpact('g1').results).toBeGreaterThan(0);

    expect(groups.deleteGroup('g1')).toBe(true);

    expect(groups.getGroupDeletionImpact('g1')).toEqual({ assignments: 0, results: 0 });
    expect(state.testResults().some((r) => assignmentIds.includes(r.assignmentId))).toBe(false);
  });

  it('keeps the marks of an unassigned student out of the group statistics', () => {
    setCurrentUserRole('Admin');
    const result = state.testResults().find((r) => r.assignmentId === 'a1')!;
    const total = state.testResults().length;
    const before = tests.getAssignedTest('a1')!.stats.attempts;

    groups.unassignStudent('g1', result.userId);

    expect(tests.getAssignedTest('a1')!.stats.attempts).toBeLessThan(before);
    expect(state.testResults().length).toBe(total);
  });

  it('finds a student by full name', () => {
    setCurrentUserRole('Teacher');
    const student = state.users().find((user) => user.id === 'u2')!;
    const query = `${student.nombre} ${student.apellidos}`;

    const found = groups.listAssignedStudents('g2', { ...FIRST_PAGE, query }).items;

    expect(found.map(({ id }) => id)).toContain('u2');
  });

  it('keeps exam questions out of practice until it closes with review enabled', () => {
    setCurrentUserRole('Admin');
    const userId = TestBed.inject(UserService).currentUser().id;
    state.updateStore('GROUP', (all) =>
      all.map((group) => (group.id === 'g1' ? { ...group, students: [userId] } : group)),
    );
    const { testId } = state.testAssignments().find((a) => a.groupId === 'g1')!;
    const setTest = (date: string, showCorrectAnswers: boolean) =>
      state.updateStore('TEST', (all) =>
        all.map((t) => (t.id === testId ? { ...t, date, showCorrectAnswers } : t)),
      );
    const isPractisable = () => tests.getPracticeQuestions().some((q) => q.testId === testId);

    setTest('', true);
    expect(isPractisable()).toBe(false);
    setTest('2000-01-01', false);
    expect(isPractisable()).toBe(false);
    setTest('2000-01-01', true);
    expect(isPractisable()).toBe(true);
  });

  it('rejects an attempt started after the deadline', () => {
    setCurrentUserRole('Admin');
    const userId = TestBed.inject(UserService).currentUser().id;
    state.updateStore('GROUP', (all) =>
      all.map((group) => (group.id === 'g1' ? { ...group, students: [userId] } : group)),
    );
    state.updateStore('TEST', (all) => all.map((t) => ({ ...t, date: '2000-01-01' })));
    const send = (startedAt: number) =>
      tests.sendTestResponses('a1', {
        startedAt,
        mark: 5,
        wrongAnsweredQuestions: 0,
        notAnsweredQuestions: 0,
        respuestas: [],
      });

    expect(send(Date.now())).toBeNull();
    expect(send(new Date('1999-12-31').getTime())).not.toBeNull();
  });

  it('only offers students for assignment', () => {
    setCurrentUserRole('Teacher');

    const offered = groups.listNotAssignedStudents('g2', FIRST_PAGE).items;

    expect(offered.every((user) => user.rol === 'Student')).toBe(true);
  });
});
