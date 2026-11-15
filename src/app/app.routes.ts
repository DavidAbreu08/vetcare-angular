import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleAdminGuard } from './core/guards/role-admin.guard';
import { RoleEmployeeGuard } from './core/guards/role-employee.guard';
import { RoleClientGuard } from './core/guards/role-client.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home',
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./modules/home/home.component').then(
        (component) => component.HomeComponent,
      ),
  },
  {
    path: 'user',
    data: { layout: 'authenticated' },
    loadChildren: () =>
      import('./modules/user/user.routes').then((route) => route.routes),
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./modules/auth/auth.routes').then((route) => route.routes),
  },
  {
    path: 'admin',
    data: { layout: 'authenticated' },
    loadChildren: () =>
      import('./modules/admin/admin.routes').then((route) => route.routes),
    canActivate: [AuthGuard, RoleAdminGuard],
    canActivateChild: [AuthGuard, RoleAdminGuard],
  },
  {
    path: 'employee',
    data: { layout: 'authenticated' },
    loadChildren: () =>
      import('./modules/employee/employee.routes').then(
        (route) => route.routes,
      ),
    canActivate: [AuthGuard, RoleEmployeeGuard],
    canActivateChild: [AuthGuard, RoleEmployeeGuard],
  },
  {
    path: 'client',
    data: { layout: 'authenticated' },
    loadChildren: () =>
      import('./modules/client/client.routes').then((route) => route.routes),
    canActivate: [AuthGuard, RoleClientGuard],
    canActivateChild: [AuthGuard, RoleClientGuard],
  },
  { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'home' },
];
