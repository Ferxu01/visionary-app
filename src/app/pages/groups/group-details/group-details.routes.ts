import { Routes } from '@angular/router';
import { ownGroupGuard } from '@core/guards/ownership.guard';
import { permissionGuard } from '@core/guards/permission.guard';

export const groupDetailsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./group-details.component').then((m) => m.GroupDetailsComponent),
  },
  {
    path: 'assign',
    canActivate: [permissionGuard('groups:manage'), ownGroupGuard],
    loadComponent: () =>
      import('./assignable-students/assignable-students.component').then(
        (m) => m.AssignableStudentsComponent,
      ),
  },
];
