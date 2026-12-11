import { inject } from '@angular/core';
import { type ActivatedRouteSnapshot, type CanActivateFn, Router } from '@angular/router';
import { GroupsService } from '@core/services/groups.service';
import { PermissionService } from '@core/services/roles/permission.service';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';

/**
 * Crea un guard que comprueba el acceso al recurso de la URL; sin él redirige a `/model3d`.
 * Si el recurso no existe se deja pasar: no hay nada que proteger y la página ya lo gestiona.
 */
function resourceGuard(isAllowed: (route: ActivatedRouteSnapshot) => boolean): CanActivateFn {
  return (route) => isAllowed(route) || inject(Router).createUrlTree(['/model3d']);
}

/** `:id` es un grupo que el usuario gestiona. */
export const ownGroupGuard = resourceGuard((route) => {
  const permissions = inject(PermissionService);
  const group = inject(GroupsService).getGroup(route.params['id']);
  return !group || permissions.owns(group.teacherId);
});

/** `:id` es un grupo que el usuario gestiona o en el que está como alumno. */
export const viewGroupGuard = resourceGuard((route) => {
  const groups = inject(GroupsService);
  const group = groups.getGroup(route.params['id']);
  return !group || groups.canViewGroup(group);
});

/** `:id` es una plantilla propia. */
export const ownTestGuard = resourceGuard((route) => {
  const permissions = inject(PermissionService);
  const test = inject(TestsService).getTest(route.params['id']);
  return !test || permissions.owns(test.teacherId);
});

/** `:id` es una asignación a un grupo propio. */
export const ownAssignmentGuard = resourceGuard((route) => {
  const permissions = inject(PermissionService);
  const group = inject(TestsService).getAssignedTest(route.params['id'])?.group;
  return !group || permissions.owns(group.teacherId);
});

/** `:studentId` es alumno de algún grupo propio. */
export const ownStudentGuard = resourceGuard((route) => {
  const permissions = inject(PermissionService);
  return inject(GroupsService)
    .getGroupsByUser(route.params['studentId'])
    .some((group) => permissions.owns(group.teacherId));
});

/** `:id` es una asignación a un grupo en el que el usuario está como alumno. */
export const enrolledAssignmentGuard = resourceGuard((route) => {
  const userId = inject(UserService).currentUser().id;
  const group = inject(TestsService).getAssignedTest(route.params['id'])?.group;
  return !group || group.students.includes(userId);
});
