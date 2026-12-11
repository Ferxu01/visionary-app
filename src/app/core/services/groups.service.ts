import { inject, Injectable } from '@angular/core';
import { Group } from '@core/models/group.model';
import type { Page, PageRequest } from '@core/models/pagination.model';
import type { GroupMember, Student, User } from '@core/models/user.model';
import { paginate, type SearchFields } from '@core/utils/pagination.util';
import { CoreStateService } from './core-state.service';
import { PermissionService } from './roles/permission.service';
import { UserService } from './users.service';

const GROUP_SEARCH_FIELDS: SearchFields<Group> = (group) => [group.name, group.subject];
const STUDENT_SEARCH_FIELDS: SearchFields<Student> = (student) => [
  `${student.nombre} ${student.apellidos}`,
  student.nombre,
  student.apellidos,
  student.correo,
];

const MANAGED_MEMBER_SEARCH_FIELDS: SearchFields<GroupMember> = (member) => [
  `${member.nombre} ${member.apellidos}`,
  member.nombre,
  member.apellidos,
  member.correo,
];
const MEMBER_SEARCH_FIELDS: SearchFields<GroupMember> = (member) => [
  `${member.nombre} ${member.apellidos}`,
  member.nombre,
  member.apellidos,
];

@Injectable({ providedIn: 'root' })
export class GroupsService {
  private readonly state = inject(CoreStateService);
  private readonly usersService = inject(UserService);
  private readonly permissionService = inject(PermissionService);

  /** Grupos que ve el usuario: los que gestiona o, si no puede gestionar, aquellos en los que está. */
  getVisibleGroups(): Group[] {
    if (!this.permissionService.can('groups:manage')) {
      return this.getGroupsByUser(this.usersService.currentUser().id);
    }
    return this.state.groups().filter((group) => this.permissionService.owns(group.teacherId));
  }

  listGroups(request: PageRequest): Page<Group> {
    return paginate(this.getVisibleGroups(), request, GROUP_SEARCH_FIELDS);
  }

  getGroup(id: Group['id']): Group | null {
    const group = this.state.groups().find((g) => g.id === id);
    if (!group) return null;
    return group;
  }

  /** Su profesor es quien lo crea, salvo que quien puede asignarlo elija otro. */
  addGroup(group: Omit<Group, 'teacherId'> & Partial<Pick<Group, 'teacherId'>>): void {
    if (!this.permissionService.can('groups:manage')) return;

    const teacherId =
      this.getAssignableTeacherId(group.teacherId) ?? this.usersService.currentUser().id;
    this.state.updateStore('GROUP', (groups) => [...groups, { ...group, teacherId }]);
  }

  editGroup(
    id: Group['id'],
    data: Partial<Pick<Group, 'name' | 'subject' | 'teacherId'>>,
  ): Group | null {
    const group = this.getManagedGroup(id);
    if (!group) return null;

    const { teacherId: requestedTeacherId, ...changes } = data;
    const teacherId = this.getAssignableTeacherId(requestedTeacherId) ?? group.teacherId;

    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) => (g.id === id ? { ...g, ...changes, teacherId } : g)),
    );
    return this.getGroup(id);
  }

  /** Lo que se perderá además del grupo al borrarlo. */
  getGroupDeletionImpact(id: Group['id']): { assignments: number; results: number } {
    const assignmentIds = this.getAssignmentIds(id);
    return {
      assignments: assignmentIds.size,
      results: this.state.testResults().filter((r) => assignmentIds.has(r.assignmentId)).length,
    };
  }

  /** Borra el grupo con sus asignaciones de tests y los resultados de estas. */
  deleteGroup(id: Group['id']): boolean {
    if (!this.getManagedGroup(id)) return false;

    const assignmentIds = this.getAssignmentIds(id);
    this.state.updateStore('TEST_RESULT', (results) =>
      results.filter((r) => !assignmentIds.has(r.assignmentId)),
    );
    this.state.updateStore('TEST_ASSIGNMENT', (assignments) =>
      assignments.filter((a) => !assignmentIds.has(a.id)),
    );
    this.state.updateStore('GROUP', (groups) => groups.filter((g) => g.id !== id));
    return true;
  }

  listNotAssignedStudents(groupId: Group['id'], request: PageRequest): Page<Student> {
    const group = this.getManagedGroup(groupId);
    const notAssigned = group
      ? this.usersService
          .getUsers()
          .filter((user) => user.rol === 'Student' && !group.students.includes(user.id))
      : [];
    return paginate(notAssigned, request, STUDENT_SEARCH_FIELDS);
  }

  /** El grupo lo ven quien lo gestiona y sus alumnos. */
  canViewGroup(group: Group): boolean {
    if (!this.permissionService.can('groups:view')) return false;
    const userId = this.usersService.currentUser().id;
    return group.students.includes(userId) || !!this.getManagedGroup(group.id);
  }

  /** Profesor del grupo, con su correo de contacto. */
  getGroupTeacher(group: Group): User | null {
    return this.canViewGroup(group) ? this.usersService.getUser(group.teacherId) : null;
  }

  /** Alumnos del grupo. Sus compañeros no reciben los correos, ni pueden buscar por ellos. */
  listAssignedStudents(groupId: Group['id'], request: PageRequest): Page<GroupMember> {
    const group = this.getGroup(groupId);
    const students = group && this.canViewGroup(group) ? group.students : [];
    const assigned = this.usersService.getUsers().filter((user) => students.includes(user.id));
    if (this.getManagedGroup(groupId)) {
      return paginate<GroupMember>(assigned, request, MANAGED_MEMBER_SEARCH_FIELDS);
    }

    const classmates = assigned.map(({ id, nombre, apellidos, foto }) => ({
      id,
      nombre,
      apellidos,
      foto,
    }));
    return paginate<GroupMember>(classmates, request, MEMBER_SEARCH_FIELDS);
  }

  assignStudent(groupId: Group['id'], studentId: Student['id']): void {
    const group = this.getManagedGroup(groupId);
    if (!group || group.students.includes(studentId)) return;
    if (this.usersService.getUser(studentId)?.rol !== 'Student') return;

    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) => (g.id === groupId ? { ...g, students: [...g.students, studentId] } : g)),
    );
  }

  unassignStudent(groupId: Group['id'], studentId: Student['id']): void {
    if (!this.getManagedGroup(groupId)) return;

    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) =>
        g.id === groupId ? { ...g, students: g.students.filter((id) => id !== studentId) } : g,
      ),
    );
  }

  /** El profesor pedido, solo si el usuario puede asignarlo y ese usuario es profesor. */
  private getAssignableTeacherId(teacherId?: User['id']): User['id'] | null {
    if (!teacherId || !this.permissionService.can('groups:assignTeacher')) return null;
    return this.usersService.getUser(teacherId)?.rol === 'Teacher' ? teacherId : null;
  }

  private getAssignmentIds(groupId: Group['id']): Set<string> {
    return new Set(
      this.state
        .testAssignments()
        .filter((assignment) => assignment.groupId === groupId)
        .map((assignment) => assignment.id),
    );
  }

  /** El grupo, solo si el usuario puede gestionarlo. */
  private getManagedGroup(id: Group['id']): Group | null {
    const group = this.getGroup(id);
    return group && this.permissionService.canOn('groups:manage', group.teacherId) ? group : null;
  }

  // ------------ AUXILIAR METHODS/SERVICES ------------
  getGroupsByUser(userId: User['id']): Group[] {
    return this.state.groups().filter((g) => g.students.includes(userId));
  }
}
