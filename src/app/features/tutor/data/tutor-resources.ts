import { Signal, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { forkJoin, map } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { splitReservations } from './schedule';
import { TutorApi } from './tutor-api';

/**
 * Data of one screen. It lives and dies with the component and is keyed by the signed-in user, so nothing
 * survives a sign-out or leaks to the next person. `data()` is null while loading or after a failure.
 */
export interface Loaded<T> {
  data: Signal<T | null>;
  error: Signal<unknown>;
  reload(): void;
}

interface ResourceLike<T> {
  hasValue(): boolean;
  value: Signal<T | undefined>;
  error: Signal<unknown>;
  reload(): boolean;
}

export function loaded<T>(resource: ResourceLike<T>): Loaded<T> {
  return {
    // Reading value() of a failed resource throws, hence the guard.
    data: computed(() => (resource.hasValue() ? (resource.value() ?? null) : null)),
    error: computed(() => resource.error()),
    reload: () => void resource.reload(),
  };
}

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
