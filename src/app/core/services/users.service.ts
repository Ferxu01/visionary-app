import { computed, inject, Injectable, signal } from '@angular/core';
import type {
  PasswordChangeRequest,
  PasswordChangeResult,
  User,
  UserProfileChanges,
  UserProfileUpdateResult,
} from '../models/user.model';
import { CoreStateService } from './core-state.service';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly state = inject(CoreStateService);

  /** Modo DEMO: el usuario actual es el primero de los mocks. */
  private readonly currentUserId = signal<User['id']>(this.state.users()[0].id);

  /** Se deriva del store para reflejar al momento los cambios del perfil. */
  readonly currentUser = computed<User>(
    () => this.getUser(this.currentUserId()) ?? this.state.users()[0],
  );

  getUsers(): User[] {
    return this.state.users();
  }

  getUser(id: User['id']): User | null {
    const user = this.state.users().find((u) => u.id === id);
    if (!user) return null;
    return user;
  }

  /** Actualiza los datos personales del usuario actual. El correo no puede estar en uso por otro usuario. */
  updateCurrentUser(changes: UserProfileChanges): UserProfileUpdateResult {
    const id = this.currentUserId();
    const email = changes.correo.trim().toLowerCase();
    const emailInUse = this.state
      .users()
      .some((user) => user.id !== id && user.correo.toLowerCase() === email);
    if (emailInUse) return { status: 'error', reason: 'email-in-use' };

    this.state.updateStore('USER', (users) =>
      users.map((user) => (user.id === id ? { ...user, ...changes } : user)),
    );
    return { status: 'success' };
  }

  /**
   * Cambia la contraseña del usuario actual.
   * Sin autenticación no hay credenciales con las que comprobar la contraseña actual,
   * así que, hasta que exista backend, la verificación nunca se supera.
   */
  changePassword(request: PasswordChangeRequest): PasswordChangeResult {
    const storedPassword: string | null = null;
    if (storedPassword === null || request.currentPassword !== storedPassword) {
      return { status: 'error', reason: 'invalid-current-password' };
    }
    return { status: 'success' };
  }
}
