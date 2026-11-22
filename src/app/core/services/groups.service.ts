import { inject, Injectable } from '@angular/core';
import { Group } from '@core/models/group.model';
import type { Page, PageRequest } from '@core/models/pagination.model';
import { Student, User } from '@core/models/user.model';
import { paginate, type SearchFields } from '@core/utils/pagination.util';
import { CoreStateService } from './core-state.service';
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

  getGroups(): Group[] {
    return this.state.groups();
  }

  listGroups(request: PageRequest): Page<Group> {
    return paginate(this.state.groups(), request, GROUP_SEARCH_FIELDS);
  }

  getGroup(id: Group['id']): Group | null {
    const group = this.state.groups().find((g) => g.id === id);
    if (!group) return null;
    return group;
  }

  addGroup(group: Group): void {
    this.state.updateStore('GROUP', (groups) => [...groups, group]);
  }

  editGroup(id: Group['id'], data: Partial<Group>): Group | null {
    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) => (g.id === id ? { ...g, ...data } : g)),
    );
    return this.getGroup(id);
  }

  deleteGroup(id: Group['id']): boolean {
    this.state.updateStore('GROUP', (groups) => groups.filter((g) => g.id !== id));
    return true;
  }

  listNotAssignedStudents(groupId: Group['id'], request: PageRequest): Page<Student> {
    const students = this.getGroup(groupId)?.students ?? [];
    const notAssigned = this.usersService.getUsers().filter((user) => !students.includes(user.id));
    return paginate(notAssigned, request, STUDENT_SEARCH_FIELDS);
  }

  listAssignedStudents(groupId: Group['id'], request: PageRequest): Page<Student> {
    const students = this.getGroup(groupId)?.students ?? [];
    const assigned = this.usersService.getUsers().filter((user) => students.includes(user.id));
    return paginate(assigned, request, STUDENT_SEARCH_FIELDS);
  }

  assignStudent(groupId: Group['id'], studentId: Student['id']): void {
    const group = this.getGroup(groupId);
    if (!group || group.students.includes(studentId)) return;

    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) => (g.id === groupId ? { ...g, students: [...g.students, studentId] } : g)),
    );
  }

  unassignStudent(groupId: Group['id'], studentId: Student['id']): void {
    if (!this.getGroup(groupId)) return;

    this.state.updateStore('GROUP', (groups) =>
      groups.map((g) =>
        g.id === groupId ? { ...g, students: g.students.filter((id) => id !== studentId) } : g,
      ),
    );
  }

  // ------------ AUXILIAR METHODS/SERVICES ------------
  getGroupsByUser(userId: User['id']): Group[] {
    return this.state.groups().filter((g) => g.students.includes(userId));
  }
}
