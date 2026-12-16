import { Routes } from '@angular/router';

/** Tutor Portal. The booking wizard is outside the tabs, so nothing competes with finishing it. */
export const tutorRoutes: Routes = [
  {
    path: 'marcar',
    title: 'VetCare',
    loadComponent: () => import('./pages/booking.page').then((m) => m.BookingPage),
  },
  {
    path: '',
    title: 'VetCare',
    loadComponent: () => import('./ui/tutor-shell').then((m) => m.TutorShell),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/home.page').then((m) => m.HomePage) },
      { path: 'animais', loadComponent: () => import('./pages/animals.page').then((m) => m.AnimalsPage) },
      { path: 'animais/novo', loadComponent: () => import('./pages/animal-new.page').then((m) => m.AnimalNewPage) },
      { path: 'animais/:id', loadComponent: () => import('./pages/animal.page').then((m) => m.AnimalPage) },
      { path: 'animais/:id/editar', loadComponent: () => import('./pages/animal-edit.page').then((m) => m.AnimalEditPage) },
      { path: 'marcacoes', loadComponent: () => import('./pages/reservations.page').then((m) => m.ReservationsPage) },
      { path: 'marcacoes/:id', loadComponent: () => import('./pages/reservation.page').then((m) => m.ReservationPage) },
    ],
  },
];
