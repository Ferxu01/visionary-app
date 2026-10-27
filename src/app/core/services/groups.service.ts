import { inject, Injectable, signal } from '@angular/core';
import { Group } from '@core/models/group.model';
import { Student, User } from '@core/models/user.model';
import { ApiResponse, DEFAULT_PAGINATION, getDataItems, mapApiData } from '../models/http.model';
import { MOCK_GROUPS } from './mocks/groups.mock';
import { UserService } from './users.service';

@Injectable({ providedIn: 'root' })
export class GroupsService {
  private readonly usersService = inject(UserService);

  private readonly _groups = signal<Group[]>(MOCK_GROUPS);

  private readonly groups = this._groups.asReadonly();

  getGroups(): ApiResponse<Group> {
    return mapApiData(this.groups());
  }

  getGroup(id: Group['id']): Group | null {
    const group = this._groups().find((g) => g.id === id);
    if (!group) return null;
    return group;
  }

  addGroup(group: Group): void {
    this._groups.update((groups) => [...groups, group]);
  }

  editGroup(id: Group['id'], data: Partial<Group>): Group | null {
    this._groups.update((groups) => groups.map((g) => (g.id === id ? { ...g, ...data } : g)));

    const updatedGroup = this.getGroup(id);
    if (!updatedGroup) return null;
    return updatedGroup;
  }

  deleteGroup(id: Group['id']): boolean {
    this._groups.update((groups) => groups.filter((g) => g.id !== id));
    return true;
  }

  getNotAssignedStudents(groupId: Group['id']): ApiResponse<Student> {
    const group = this.getGroup(groupId);
    if (!group)
      return {
        items: [],
        page: DEFAULT_PAGINATION,
      };

    const notAssignedStudents = getDataItems(this.usersService.getUsers()).filter(
      (user) => !group.students.includes(user.id),
    );
    return mapApiData(notAssignedStudents);
  }

  getAssignedStudents(groupId: Group['id']): ApiResponse<Student> {
    const group = this.getGroup(groupId);
    if (!group || !group.students) {
      return {
        items: [],
        page: DEFAULT_PAGINATION,
      };
    }

    const assignedStudents = getDataItems(this.usersService.getUsers()).filter((alumno) =>
      group.students.includes(alumno.id),
    );
    return mapApiData(assignedStudents);
  }

  assignStudent(groupId: Group['id'], studentId: Student['id']): void {
    const group = this.getGroup(groupId);
    if (!group || group.students.includes(studentId)) return;

    this._groups.update((groups) =>
      groups.map((g) => (g.id === groupId ? { ...g, students: [...g.students, studentId] } : g)),
    );
  }

  unassignStudent(groupId: Group['id'], studentId: Student['id']): void {
    const group = this.getGroup(groupId);
    if (!group) return;

    this._groups.update((groups) =>
      groups.map((g) =>
        g.id === groupId ? { ...g, students: g.students.filter((id) => id !== studentId) } : g,
      ),
    );
  }

  // ------------ AUXILIAR METHODS/SERVICES ------------
  getGroupsByUser(userId: User['id']): Group[] {
    return this._groups().filter((g) => g.students.includes(userId));
  }
}
