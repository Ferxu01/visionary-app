import { Routes } from '@angular/router';
import { RoleGuard } from '@core/guards/role.guard';
import { LayoutComponent } from './layout/layout.component';
import { Model3dComponent } from './pages/model-3d/model-3d.component';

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
        component: Model3dComponent,
      },
      {
        path: 'groups',
        loadChildren: () => import('./pages/groups/groups.routes').then((m) => m.routes),
        canActivate: [RoleGuard(['Admin', 'Teacher', 'Student'])],
      },
      {
        path: 'tests',
        loadChildren: () => import('./pages/tests/tests.routes').then((m) => m.routes),
      },
      {
        path: 'profile',
        loadChildren: () => import('./pages/profile/profile.routes').then((m) => m.routes),
      },
      // {
      //   path: 'admin',
      //   canActivate: [RoleGuard(['Admin'])],
      // },
    ],
  },
  { path: '**', redirectTo: 'model3d', pathMatch: 'full' },
];
