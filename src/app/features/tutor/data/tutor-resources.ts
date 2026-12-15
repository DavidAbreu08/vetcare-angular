import { inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { loaded } from '../../../shared/loaded';
import { splitReservations } from './schedule';
import { TutorApi } from './tutor-api';

export function injectAnimals() {
  const api = inject(TutorApi);
  const session = inject(SessionStore);
  return loaded(rxResource({ params: () => session.user()?.id, stream: ({ params }) => api.animals(params) }));
}

/** Two requests, so a long history can never push the upcoming ones out of the page. */
export function injectReservations() {
  const api = inject(TutorApi);
  const session = inject(SessionStore);
  return loaded(
    rxResource({
      params: () => session.user()?.id,
      stream: ({ params }) => {
        const now = new Date();
        const instant = now.toISOString();
        return forkJoin([api.reservations(params, { from: instant }), api.reservations(params, { to: instant })]).pipe(
          map(([future, past]) => splitReservations([...future, ...past], now)),
        );
      },
    }),
  );
}
