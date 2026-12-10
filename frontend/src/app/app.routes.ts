import { Routes } from '@angular/router';
import { AuthCallbackComponent, SilentCallbackComponent } from 'core/callbacks';
import { AuthenticationGuard } from 'core/guards';

export const routes: Routes = [
  {
    path: 'auth-callback',
    component: AuthCallbackComponent,
  },
  {
    path: 'silent-callback',
    component: SilentCallbackComponent,
  },
  {
    path: 'dashboard',
    loadChildren: () =>
      import('./pages/dashboard/dashboard.routes').then(
        (m) => m.DASHBOARD_ROUTES,
      ),
  },
  {
    path: 'operations',
    loadChildren: () =>
      import('./pages/operations/operations.routes').then(
        (m) => m.OPERATIONS_ROUTES,
      ),
  },
  {
    path: 'drive',
    loadChildren: () =>
      import('./pages/drive/drive.routes').then((m) => m.DRIVE_ROUTES),
  },
  {
    path: 'relatorio',
    canActivate: [AuthenticationGuard],
    loadComponent: () =>
      import('./pages/relatorio-web/relatorio-web.component').then(
        (m) => m.RelatorioWebComponent,
      ),
  },
  {
    path: 'ver',
    loadComponent: () =>
      import('./pages/relatorio-web/relatorio-web.component').then(
        (m) => m.RelatorioWebComponent,
      ),
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
