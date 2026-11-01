import { Routes } from '@angular/router';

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
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./test-templates/test-templates.component').then(
                (m) => m.TestTemplatesComponent,
              ),
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./test-form/test-form.component').then((m) => m.TestFormComponent),
          },
          {
            path: 'edit/:id',
            loadComponent: () =>
              import('./test-form/test-form.component').then((m) => m.TestFormComponent),
          },
        ],
      },
    ],
  },
];
