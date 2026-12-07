import { Routes } from '@angular/router';
import { AuthenticationGuard, RoleAuthorizationGuard } from 'core/guards';
import { DriveLayoutComponent } from './drive-layout/drive-layout.component';

export const DRIVE_ROUTES: Routes = [
  {
    path: '',
    component: DriveLayoutComponent,
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: {
      context: 'drive',
      roles: ['drive'],
    },
  },
];
