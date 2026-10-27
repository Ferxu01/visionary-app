import { inject, Injectable } from '@angular/core';
import { Group } from '@core/models/group.model';
import { Student, User } from '@core/models/user.model';
import { ApiResponse, DEFAULT_PAGINATION, getDataItems, mapApiData } from '../models/http.model';
import { CoreStateService } from './core-state.service';
import { UserService } from './users.service';

@Injectable({ providedIn: 'root' })
export class GroupsService {
  private readonly state = inject(CoreStateService);
  private readonly usersService = inject(UserService);

  getGroups(): ApiResponse<Group> {
    return mapApiData(this.state.groups());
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

  getNotAssignedStudents(groupId: Group['id']): ApiResponse<Student> {
    const group = this.getGroup(groupId);
    if (!group) return { items: [], page: DEFAULT_PAGINATION };

    const notAssigned = getDataItems(this.usersService.getUsers()).filter(
      (user) => !group.students.includes(user.id),
    );
    return mapApiData(notAssigned);
  }

  getAssignedStudents(groupId: Group['id']): ApiResponse<Student> {
    const group = this.getGroup(groupId);
    if (!group?.students) return { items: [], page: DEFAULT_PAGINATION };

    const assigned = getDataItems(this.usersService.getUsers()).filter((student) =>
      group.students.includes(student.id),
    );
    return mapApiData(assigned);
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
