import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../../modules/auth/auth.service';
import { environment } from '../../../environments/environment';
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const api = environment.api.url.replace(/\/$/, '');
  const isApi =
    req.url === api ||
    req.url.startsWith(api + '/') ||
    req.url.startsWith(api + '?');
  const storedToken = isApi ? auth.getToken() : null;
  const token = storedToken && auth.isLoggedIn() ? storedToken : null;
  const request = token
    ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })
    : req;
  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        isApi &&
        storedToken &&
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        auth.getToken() === storedToken
      ) {
        auth.logout();
        if (!router.url.startsWith('/auth/'))
          router.navigate(['/auth/login'], {
            queryParams: { returnUrl: router.url },
          });
      }
      return throwError(() => error);
    }),
  );
};
