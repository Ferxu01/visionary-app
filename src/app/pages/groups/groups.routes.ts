import { Routes } from '@angular/router';
import { confirmLeaveGuard } from '@core/guards/can-deactivate.guard';
import { ownGroupGuard, viewGroupGuard } from '@core/guards/ownership.guard';
import { permissionGuard } from '@core/guards/permission.guard';

export const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        loadComponent: () => import('./groups.component').then((m) => m.GroupsComponent),
      },
      {
        path: 'new',
        canActivate: [permissionGuard('groups:manage')],
        loadComponent: () =>
          import('./group-form/group-form.component').then((m) => m.GroupFormComponent),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: 'edit/:id',
        canActivate: [permissionGuard('groups:manage'), ownGroupGuard],
        loadComponent: () =>
          import('./group-form/group-form.component').then((m) => m.GroupFormComponent),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: ':id',
        canActivate: [permissionGuard('groups:view'), viewGroupGuard],
        loadChildren: () =>
          import('./group-details/group-details.routes').then((m) => m.groupDetailsRoutes),
      },
    ],
  },
];
