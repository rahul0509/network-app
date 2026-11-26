import { Routes } from '@angular/router';
import { authGuard,guestGuard,roleMatchGuard } from './core/auth.gaurd';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((module) => module.LoginComponent),
  },
  {
    path: 'dashboard',
    canMatch: [roleMatchGuard],
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (module) => module.DashboardComponent,
      ),
  },
  {
    path: 'admin',
    canMatch: [roleMatchGuard],
    canActivate: [authGuard],
    data: { allowedRoles: ['admin'] },
    loadComponent: () =>
      import('./features/admin/admin.component').then((module) => module.AdminComponent),
  },
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./features/forbidden/forbidden.component').then((module) => module.ForbiddenComponent),
  },
  { path: '**', redirectTo: 'dashboard' },
];
