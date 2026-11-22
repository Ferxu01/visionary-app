import { Routes } from '@angular/router';
import { confirmLeaveGuard } from '@core/guards/can-deactivate.guard';

export const TEST_TEMPLATES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./test-templates.component').then((m) => m.TestTemplatesComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./test-form/test-form.component').then((m) => m.TestFormComponent),
    canDeactivate: [confirmLeaveGuard],
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./test-form/test-form.component').then((m) => m.TestFormComponent),
    canDeactivate: [confirmLeaveGuard],
  },
];
