import { Injectable, signal } from '@angular/core';
import { ApiResponse, mapApiData } from '../models/http.model';
import { User } from '../models/user.model';
import { MOCK_USERS } from './mocks/users.mock';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly _users = signal<User[]>(MOCK_USERS);

  readonly currentUser = signal<User>(this._users()[0]);
  private readonly users = this._users.asReadonly();

  getUsers(): ApiResponse<User> {
    return mapApiData(this.users());
  }

  getUser(id: User['id']): User | null {
    const user = this._users().find((u) => u.id === id);
    if (!user) return null;
    return user;
  }
}
