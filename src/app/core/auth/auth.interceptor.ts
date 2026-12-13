import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { HttpContext, HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { API_BASE_URL, isApiRequest } from '../http/api-url';
import { AUTH_REQUEST, AUTH_RETRIED } from './auth-context';
import { SessionStore } from './session.store';

/**
 * Adds credentials to VetCare API requests only (never to other hosts):
 * - always `withCredentials` and `X-Requested-With` (the CSRF header the cookie routes require);
 * - the in-memory access token on bearer requests, refreshed first when it is about to expire;
 * - one refresh and one retry after a 401; a second 401, or a 401 on a state-changing auth call, ends the session.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const document = inject(DOCUMENT);
  const pageOrigin = isPlatformBrowser(inject(PLATFORM_ID)) ? document.location.origin : null;
  if (!isApiRequest(req.url, inject(API_BASE_URL), pageOrigin)) return next(req);

  const kind = req.context.get(AUTH_REQUEST);
  const apiRequest = req.clone({ withCredentials: true, setHeaders: { 'X-Requested-With': 'XMLHttpRequest' } });
  if (kind === 'public' || kind === 'cookie') return next(apiRequest);

  const session = inject(SessionStore);
  const withToken = (request: HttpRequest<unknown>, token: string | null) =>
    token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

  return from(session.getAccessToken()).pipe(
    switchMap((token) =>
      next(withToken(apiRequest, token)).pipe(
        catchError((error: unknown) => {
          if (!token || !(error instanceof HttpErrorResponse) || error.status !== 401) {
            return throwError(() => error);
          }
          if (kind === 'bearer-no-retry' || req.context.get(AUTH_RETRIED)) {
            session.rejectToken(token);
            return throwError(() => error);
          }
          return from(session.refreshAfterUnauthorized(token)).pipe(
            switchMap((fresh) => {
              if (!fresh) return throwError(() => error);
              const retry = withToken(
                apiRequest.clone({ context: new HttpContext().set(AUTH_REQUEST, kind).set(AUTH_RETRIED, true) }),
                fresh,
              );
              return next(retry).pipe(
                catchError((retryError: unknown) => {
                  if (retryError instanceof HttpErrorResponse && retryError.status === 401) session.rejectToken(fresh);
                  return throwError(() => retryError);
                }),
              );
            }),
          );
        }),
      ),
    ),
  );
};
