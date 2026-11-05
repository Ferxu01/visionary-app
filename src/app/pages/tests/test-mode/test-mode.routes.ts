import { Routes } from '@angular/router';

export const TEST_TAKE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./test-mode.component').then((m) => m.TestModeComponent),
  },
  {
    path: 'exam/:id',
    loadComponent: () => import('./test-exam/test-exam.component').then((m) => m.TestExamComponent),
  },
  {
    path: 'practice',
    loadComponent: () =>
      import('./test-practice/test-practice.component').then((m) => m.TestPracticeComponent),
  },
];
