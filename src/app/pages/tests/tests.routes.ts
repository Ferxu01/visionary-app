import { Routes } from '@angular/router';
import { RoleGuard } from '@core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    children: [
      // PÁGINA DE TEST ASIGNADOS
      {
        path: '',
        loadComponent: () => import('./tests.component').then((m) => m.TestsComponent),
      },
      {
        path: 'templates',
        loadChildren: () =>
          import('./test-templates/test-templates.routes').then((m) => m.TEST_TEMPLATES_ROUTES),
      },
      {
        path: 'marks/:id',
        loadComponent: () =>
          import('./test-marks/test-marks.component').then((m) => m.TestMarksComponent),
        canActivate: [RoleGuard(['Admin', 'Teacher'])],
      },
      {
        path: 'marks/:id/evolution',
        loadComponent: () =>
          import('./test-marks-evolution/test-marks-evolution.component').then(
            (m) => m.TestMarksEvolutionComponent,
          ),
        canActivate: [RoleGuard(['Admin', 'Teacher'])],
      },
      {
        path: 'students/:studentId/evolution',
        loadComponent: () =>
          import('./student-marks-evolution/student-marks-evolution.component').then(
            (m) => m.StudentMarksEvolutionComponent,
          ),
        canActivate: [RoleGuard(['Admin', 'Teacher'])],
      },
      {
        path: 'take',
        loadChildren: () => import('./test-mode/test-mode.routes').then((m) => m.TEST_TAKE_ROUTES),
      },
    ],
  },
];
