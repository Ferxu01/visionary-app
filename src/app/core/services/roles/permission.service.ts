import { inject, Injectable } from '@angular/core';
import type { User } from '@core/models/user.model';
import { UserService } from '../users.service';
import { type Permission, ROLE_POLICIES } from './role-policies';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly userService = inject(UserService);

  /** Indica si el rol del usuario actual tiene el permiso. Es reactivo: lee `currentUser`. */
  can(permission: Permission): boolean {
    return ROLE_POLICIES[this.userService.currentUser().rol].includes(permission);
  }

  /** Propiedad de un recurso: `Admin` gestiona los de cualquiera; el resto, solo los suyos. */
  owns(ownerId: User['id']): boolean {
    const { id, rol } = this.userService.currentUser();
    return rol === 'Admin' || ownerId === id;
  }

  /** Permiso del rol sobre un recurso concreto. */
  canOn(permission: Permission, ownerId: User['id']): boolean {
    return this.can(permission) && this.owns(ownerId);
  }
}
