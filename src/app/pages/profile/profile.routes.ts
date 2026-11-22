import { Routes } from '@angular/router';
import { confirmLeaveGuard } from '@core/guards/can-deactivate.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./profile.component').then((m) => m.ProfileComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'account' },
      {
        path: 'account',
        loadComponent: () =>
          import('./account-settings/account-settings.component').then(
            (m) => m.AccountSettingsComponent,
          ),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: 'security',
        loadComponent: () =>
          import('./security-settings/security-settings.component').then(
            (m) => m.SecuritySettingsComponent,
          ),
        canDeactivate: [confirmLeaveGuard],
      },
      {
        path: 'subscription',
        loadComponent: () =>
          import('./subscription-settings/subscription-settings.component').then(
            (m) => m.SubscriptionSettingsComponent,
          ),
      },
    ],
  },
];
