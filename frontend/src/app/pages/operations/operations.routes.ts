import { Routes } from '@angular/router';
import { AuthenticationGuard, RoleAuthorizationGuard } from 'core/guards';
import { OperationsLayoutComponent } from './operations-layout/operations-layout.component';

export const OPERATIONS_ROUTES: Routes = [
  {
    path: '',
    component: OperationsLayoutComponent,
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: {
      context: 'operations',
      roles: ['operations'],
    },
  },
  {
    path: 'cabaz-recolha',
    loadComponent: () =>
      import('./features/cabaz-recolha/cabaz-recolha.component').then(
        (m) => m.CabazRecolhaComponent,
      ),
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: { roles: ['cabaz-recolha'], context: 'operations' },
  },
  {
    path: 'cabaz-semanal',
    loadComponent: () =>
      import('./features/cabaz-semanal/cabaz-semanal.component').then(
        (m) => m.CabazSemanalComponent,
      ),
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: { roles: ['cabaz-semanal'], context: 'operations' },
  },
  {
    path: 'artigos-concorrencia',
    loadComponent: () =>
      import(
        './features/artigos-concorrencia/artigos-concorrencia.component'
      ).then((m) => m.ArtigosConcorrenciaComponent),
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: { roles: ['artigos-concorrencia'], context: 'operations' },
  },
  {
    path: 'lojas-insignias',
    loadComponent: () =>
      import('./features/lojas-insignias/lojas-insignias.component').then(
        (m) => m.LojasInsigniasComponent,
      ),
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: { roles: ['lojas-insignias'], context: 'operations' },
  },
  {
    path: 'artigos-novos',
    loadComponent: () =>
      import('./features/artigos-novos/artigos-novos.component').then(
        (m) => m.ArtigosNovosComponent,
      ),
    canActivate: [AuthenticationGuard, RoleAuthorizationGuard],
    data: { roles: ['cabaz-semanal'], context: 'operations' },
  },
];
