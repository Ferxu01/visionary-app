import { Injectable, computed, inject } from '@angular/core';
import { Role, Roles } from '@core/models/role.model';
import { User } from '@core/models/user.model';
import { UserService } from '../users.service';
import { Action, Module, ROLE_POLICIES } from './role-policies';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly userService = inject(UserService);

  readonly isAdmin = computed(() => this.isUserAdmin(this.userService.currentUser()));

  /**
   * Evalúa si el usuario actual tiene permiso para una acción
   * y/o pertenece a un rol específico.
   */
  //   hasAccess({
  //     requiredAction,
  //     requiredRole,
  //   }: {
  //     requiredAction?: string;
  //     requiredRole?: Role;
  //   }): boolean {
  //     const user = this.userService.currentUser();
  //     if (!user) return false;

  //     // 1. Si se exige un rol específico y no coincide (y no es Admin), se rechaza
  //     if (requiredRole && user.rol !== requiredRole && !this.isAdmin()) {
  //       return false;
  //     }

  //     // Si no se requiere ninguna acción adicional, basta con cumplir el rol (o ser admin)
  //     if (!requiredAction) return true;

  //     // Check Role Policies
  //     const policies = ROLE_POLICIES[user.rol] || [];
  //     if (policies.includes('*') || policies.includes(requiredAction)) {
  //       return true;
  //     }

  //     return false;
  //   }

  /**
   * Evalúa de forma reactiva si el usuario actual tiene permiso para una acción
   * y/o pertenece a un rol específico[cite: 11].
   */
  hasAccess({
    mod,
    action,
    // requiredRole,
  }: {
    mod: Module | null;
    action: Action | null;
    // requiredRole?: Role;
  }): boolean {
    const user = this.userService.currentUser();
    if (!user) return false;

    if (!mod) return false;
    if (!mod || !action) return false;

    // if (!this.satisfiesRole(user, requiredRole)) return false;

    return this.satisfiesPolicies(user, mod, action);
  }

  private isUserAdmin(user: User | null): boolean {
    return user?.rol === Roles.ADMIN;
  }

  private satisfiesRole(user: User, requiredRole?: Role): boolean {
    if (!requiredRole) return true;
    return user.rol === requiredRole || this.isAdmin();
  }

  private satisfiesPolicies(user: User, mod: Module, action: Action): boolean {
    if (this.isAdmin()) return true;

    const rolePermissions = ROLE_POLICIES[user.rol];
    if (!rolePermissions) return false;

    const moduleActions = rolePermissions[mod];
    if (!moduleActions) return false;

    // Comprueba si la acción está permitida dentro del módulo para ese rol
    const hasActionPermission = moduleActions.includes(action);
    return hasActionPermission;
  }
}
