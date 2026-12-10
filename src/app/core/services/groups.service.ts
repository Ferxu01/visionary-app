import { inject, Injectable } from '@angular/core';
import { Group } from '@core/models/group.model';
import type { Page, PageRequest } from '@core/models/pagination.model';
import { Student, User } from '@core/models/user.model';
import { paginate, type SearchFields } from '@core/utils/pagination.util';
import { CoreStateService } from './core-state.service';
import { PermissionService } from './roles/permission.service';
import { UserService } from './users.service';

const GROUP_SEARCH_FIELDS: SearchFields<Group> = (group) => [group.name, group.subject];
const STUDENT_SEARCH_FIELDS: SearchFields<Student> = (student) => [
  student.nombre,
  student.apellidos,
  student.correo,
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

  deleteGroup(id: Group['id']): boolean {
    if (!this.getManagedGroup(id)) return false;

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

  listAssignedStudents(groupId: Group['id'], request: PageRequest): Page<Student> {
    const students = this.getManagedGroup(groupId)?.students ?? [];
    const assigned = this.usersService.getUsers().filter((user) => students.includes(user.id));
    return paginate(assigned, request, STUDENT_SEARCH_FIELDS);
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
