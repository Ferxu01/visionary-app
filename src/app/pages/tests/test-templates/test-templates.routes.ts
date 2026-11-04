import { Routes } from '@angular/router';
import { canDeactivateFormGuard } from '@core/guards/can-deactivate.guard';

export const TEST_TEMPLATES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./test-templates.component').then((m) => m.TestTemplatesComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./test-form/test-form.component').then((m) => m.TestFormComponent),
    canDeactivate: [canDeactivateFormGuard],
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./test-form/test-form.component').then((m) => m.TestFormComponent),
    canDeactivate: [canDeactivateFormGuard],
  },
];
