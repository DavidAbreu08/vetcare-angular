import { Routes } from '@angular/router';

/** Clinic area, for the professional. The API only lets an employee read the reservations assigned to them. */
export const clinicRoutes: Routes = [
  {
    path: '',
    title: 'VetCare',
    loadComponent: () => import('./ui/clinic-shell').then((m) => m.ClinicShell),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/day.page').then((m) => m.DayPage) },
      { path: 'marcacoes/:id', loadComponent: () => import('./pages/reservation.page').then((m) => m.ClinicReservationPage) },
    ],
  },
];
