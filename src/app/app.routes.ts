import { Routes } from '@angular/router';
import { authGuard, guestGuard, landingGuard, noAccessGuard, roleGuard } from './core/auth/auth.guards';
import { placeholderArea } from './features/areas/area.routes';

/**
 * Public: /auth/* (sign in, sign up, password recovery; reset-password is the target of the backend emails).
 * Areas (product vision v0.3): /tutor (CLIENT), /clinica (EMPLOYEE), /gestao (ADMIN), /conta (any signed-in user).
 * canMatch keeps the code of an area from even loading for someone who cannot use it.
 * TODO(multi-org): resolve the organization from the host name and scope areas by organization and unit.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', canMatch: [landingGuard], children: [] },
  {
    path: 'auth',
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        canMatch: [guestGuard],
        title: 'VetCare',
        loadComponent: () => import('./features/auth/pages/login.page').then((m) => m.LoginPage),
      },
      {
        path: 'register',
        canMatch: [guestGuard],
        title: 'VetCare',
        loadComponent: () => import('./features/auth/pages/register.page').then((m) => m.RegisterPage),
      },
      {
        path: 'forgot-password',
        title: 'VetCare',
        loadComponent: () => import('./features/auth/pages/forgot-password.page').then((m) => m.ForgotPasswordPage),
      },
      {
        path: 'reset-password',
        title: 'VetCare',
        loadComponent: () => import('./features/auth/pages/reset-password.page').then((m) => m.ResetPasswordPage),
      },
    ],
  },
  {
    path: 'tutor',
    canMatch: [authGuard, roleGuard('CLIENT')],
    loadChildren: () => import('./features/tutor/tutor.routes').then((m) => m.tutorRoutes),
  },
  {
    path: 'clinica',
    canMatch: [authGuard, roleGuard('EMPLOYEE')],
    loadChildren: () => placeholderArea('areas.clinic', '/clinica'),
  },
  {
    path: 'gestao',
    canMatch: [authGuard, roleGuard('ADMIN')],
    loadChildren: () => placeholderArea('areas.manage', '/gestao'),
  },
  {
    path: 'conta',
    canMatch: [authGuard],
    loadComponent: () => import('./features/areas/area-shell').then((m) => m.AreaShell),
    data: { titleKey: 'areas.account', home: '/' },
    children: [{ path: '', loadComponent: () => import('./features/account/account.page').then((m) => m.AccountPage) }],
  },
  {
    path: 'sem-acesso',
    canMatch: [noAccessGuard],
    loadComponent: () => import('./features/auth/pages/no-access.page').then((m) => m.NoAccessPage),
  },
  // Old links (/login) and anything unknown go through the landing logic.
  { path: 'login', redirectTo: 'auth/login' },
  { path: '**', redirectTo: '' },
];
