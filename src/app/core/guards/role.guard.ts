import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '@core/models/role.model';
import { UserService } from '@core/services/users.service';

export const RoleGuard = (allowedRoles: Role[]): CanActivateFn => {
  return () => {
    const router = inject(Router);
    const userService = inject(UserService);
    const userRole = userService.currentUser().rol;

    // Verificamos si el usuario tiene alguno de los roles permitidos
    const isAllowed = userRole ? allowedRoles.includes(userRole) : false;
    if (isAllowed) return true;

    router.navigate(['/model3d']);
    return false;
  };
};
