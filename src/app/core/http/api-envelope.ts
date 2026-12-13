import { HttpResponse } from '@angular/common/http';
import { Observable, OperatorFunction, catchError, map, throwError } from 'rxjs';
import { ApiError, toApiError } from './api-error';

/** Response envelope of every VetCare API operation with a body. */
export interface ApiEnvelope<T> {
  status: number;
  friendlyMessage: string;
  success: boolean;
  result: T | null;
}

/** Unwraps `result` from the envelope and turns every failure into an ApiError. */
export function unwrapResult<T>(): OperatorFunction<ApiEnvelope<T>, T> {
  return (source: Observable<ApiEnvelope<T>>) =>
    source.pipe(
      map((envelope) => {
        if (!envelope || envelope.success !== true || envelope.result === null || envelope.result === undefined) {
          throw new ApiError(envelope?.status ?? 0, null, envelope?.friendlyMessage ?? null);
        }
        return envelope.result;
      }),
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
}

/** For operations whose success carries no data (202 / 204): completes with void, maps failures. */
export function expectNoContent<T>(): OperatorFunction<T | HttpResponse<T>, void> {
  return (source) =>
    source.pipe(
      map(() => undefined),
      catchError((error: unknown) => throwError(() => toApiError(error))),
    );
}
