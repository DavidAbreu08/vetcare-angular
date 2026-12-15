import { Routes } from '@angular/router';

/**
 * Management (backoffice). Requests live here for now: today only administrators may assign and confirm.
 * The product vision moves them to the reception, in the clinic area, once that role exists.
 */
export const manageRoutes: Routes = [
  {
    path: '',
    title: 'VetCare',
    loadComponent: () => import('./ui/manage-shell').then((m) => m.ManageShell),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/home.page').then((m) => m.ManageHomePage) },
      { path: 'pedidos', loadComponent: () => import('./pages/requests.page').then((m) => m.RequestsPage) },
      { path: 'servicos', loadComponent: () => import('./pages/services.page').then((m) => m.ServicesPage) },
      { path: 'especies', loadComponent: () => import('./pages/species.page').then((m) => m.SpeciesPage) },
      { path: 'equipa', loadComponent: () => import('./pages/team.page').then((m) => m.TeamPage) },
    ],
  },
];
