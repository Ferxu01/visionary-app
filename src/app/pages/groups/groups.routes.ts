import { Routes } from '@angular/router';
import { confirmLeaveGuard } from '@core/guards/can-deactivate.guard';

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
        loadComponent: () =>
          import('./group-form/group-form.component').then((m) => m.GroupFormComponent),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: 'edit/:id',
        loadComponent: () =>
          import('./group-form/group-form.component').then((m) => m.GroupFormComponent),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: ':id',
        loadChildren: () =>
          import('./group-details/group-details.routes').then((m) => m.groupDetailsRoutes),
      },
    ],
  },
];
