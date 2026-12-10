import { Routes } from '@angular/router';
import { confirmLeaveGuard } from '@core/guards/can-deactivate.guard';
import { enrolledAssignmentGuard } from '@core/guards/ownership.guard';

export const TEST_TAKE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./test-mode.component').then((m) => m.TestModeComponent),
  },
  {
    // `id`: id de la asignación del test al grupo del alumno.
    path: 'exam/:id',
    canActivate: [enrolledAssignmentGuard],
    loadComponent: () => import('./test-exam/test-exam.component').then((m) => m.TestExamComponent),
    canDeactivate: [confirmLeaveGuard],
  },
  {
    path: 'practice',
    loadComponent: () =>
      import('./test-practice/test-practice.component').then((m) => m.TestPracticeComponent),
    canDeactivate: [confirmLeaveGuard],
  },
];
