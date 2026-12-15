import { Observable, catchError, forkJoin, map, of, throwError } from 'rxjs';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { Availability } from '../../../shared/reservation';
import { ManageApi } from './manage-api';
import { Person } from './manage.models';

export interface Candidates {
  /** With a slot starting exactly at the requested time. */
  free: Person[];
  /**
   * Qualified, without such a slot. They may still be free: slots follow each person's schedule and the current
   * duration of the service, and an inactive service has none. The API decides when the appointment is confirmed.
   */
  others: Person[];
}

export function splitCandidates(
  available: Availability['employees'],
  qualified: readonly Person[],
  startAt: string,
): Candidates {
  const start = Date.parse(startAt);
  const isFree = new Set(
    available.filter((e) => e.slots.some((slot) => Date.parse(slot.startAt) === start)).map((e) => e.employeeId),
  );
  const people = new Map([...qualified, ...available].map(({ employeeId, name }) => [employeeId, { employeeId, name }]));
  const all = [...people.values()];
  return { free: all.filter((p) => isFree.has(p.employeeId)), others: all.filter((p) => !isFree.has(p.employeeId)) };
}

export function findCandidates(
  api: ManageApi,
  request: { serviceId: string; date: string; startAt: string },
): Observable<Candidates> {
  return forkJoin({
    // 409: the service was deactivated after the request was made. It can still be assigned.
    available: api.availability(request.date, request.serviceId).pipe(
      map((availability) => availability.employees),
      catchError((error: unknown) => (toApiError(error).status === 409 ? of([]) : throwError(() => error))),
    ),
    qualified: api.serviceEmployees(request.serviceId).pipe(catchError((error: unknown) => of(toApiError(error)))),
  }).pipe(
    map(({ available, qualified }) => {
      const failed = qualified instanceof ApiError;
      const candidates = splitCandidates(available, failed ? [] : qualified, request.startAt);
      // Saying that nobody is qualified would be a guess.
      if (failed && !candidates.free.length) throw qualified;
      return candidates;
    }),
  );
}
