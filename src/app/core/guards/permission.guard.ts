import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '@core/services/roles/permission.service';
import type { Permission } from '@core/services/roles/role-policies';

/** Permite la ruta solo con el permiso indicado; si no, redirige a `/model3d`. */
export const permissionGuard =
  (permission: Permission): CanActivateFn =>
  () =>
    inject(PermissionService).can(permission) || inject(Router).createUrlTree(['/model3d']);
