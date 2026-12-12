import { Routes } from '@angular/router';
import { ownAssignmentGuard, ownStudentGuard } from '@core/guards/ownership.guard';
import { permissionGuard } from '@core/guards/permission.guard';
import { provideNgtRenderer } from 'angular-three/dom';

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
        canActivate: [permissionGuard('tests:manage')],
        loadChildren: () =>
          import('./test-templates/test-templates.routes').then((m) => m.TEST_TEMPLATES_ROUTES),
      },
      {
        path: 'marks/:id',
        loadComponent: () =>
          import('./test-marks/test-marks.component').then((m) => m.TestMarksComponent),
        canActivate: [permissionGuard('tests:viewResults'), ownAssignmentGuard],
      },
      {
        path: 'marks/:id/evolution',
        loadComponent: () =>
          import('./test-marks-evolution/test-marks-evolution.component').then(
            (m) => m.TestMarksEvolutionComponent,
          ),
        canActivate: [permissionGuard('tests:viewResults'), ownAssignmentGuard],
      },
      {
        path: 'students/:studentId/evolution',
        loadComponent: () =>
          import('./student-marks-evolution/student-marks-evolution.component').then(
            (m) => m.StudentMarksEvolutionComponent,
          ),
        canActivate: [permissionGuard('tests:viewResults'), ownStudentGuard],
      },
      {
        path: 'take',
        // Las preguntas 3D usan angular-three.
        providers: [provideNgtRenderer()],
        loadChildren: () => import('./test-mode/test-mode.routes').then((m) => m.TEST_TAKE_ROUTES),
      },
    ],
  },
];
