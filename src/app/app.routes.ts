import { Routes } from '@angular/router';
import { permissionGuard } from '@core/guards/permission.guard';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'model3d',
  },
  {
    // Precios y pago: páginas a pantalla completa, fuera del layout con sidebar.
    path: 'subscriptions',
    loadChildren: () => import('./pages/subscriptions/subscriptions.routes').then((m) => m.routes),
  },
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: 'model3d',
        loadComponent: () =>
          import('./pages/model-3d/model-3d.component').then((m) => m.Model3dComponent),
      },
      {
        path: 'groups',
        loadChildren: () => import('./pages/groups/groups.routes').then((m) => m.routes),
        canActivate: [permissionGuard('groups:view')],
      },
      {
        path: 'tests',
        loadChildren: () => import('./pages/tests/tests.routes').then((m) => m.routes),
      },
      {
        path: 'profile',
        loadChildren: () => import('./pages/profile/profile.routes').then((m) => m.routes),
      },
    ],
  },
  { path: '**', redirectTo: 'model3d', pathMatch: 'full' },
];
