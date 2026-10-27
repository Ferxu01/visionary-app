import { inject, Injectable, signal } from '@angular/core';
import { ApiResponse, mapApiData } from '../models/http.model';
import { User } from '../models/user.model';
import { CoreStateService } from './core-state.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly state = inject(CoreStateService);

  readonly currentUser = signal<User>(this.state.users()[0]);

  getUsers(): ApiResponse<User> {
    return mapApiData(this.state.users());
  }

  getUser(id: User['id']): User | null {
    const user = this.state.users().find((u) => u.id === id);
    if (!user) return null;
    return user;
  }
}
