import { inject } from '@angular/core';
import { CanMatchFn, Router, UrlTree } from '@angular/router';
import { AuthRoleCode } from './auth.models';
import { areaPaths, authPaths, landingFor, safeReturnUrl } from './auth-routing';
import { SessionStore } from './session.store';

function attemptedUrl(router: Router): string | null {
  const navigation = router.currentNavigation();
  return safeReturnUrl(navigation?.extractedUrl?.toString() ?? null);
}

function toLogin(router: Router): UrlTree {
  const returnUrl = attemptedUrl(router);
  return router.createUrlTree([authPaths.login], { queryParams: returnUrl ? { returnUrl } : {} });
}

/** Needs a session. Waits for the initial session check, so a reload never bounces through the sign-in page. */
export const authGuard: CanMatchFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.whenResolved();
  return session.isAuthenticated() || toLogin(router);
};

/** Needs a session with at least one of the roles. Otherwise goes to the user's own area. */
export function roleGuard(...roles: AuthRoleCode[]): CanMatchFn {
  return async () => {
    const session = inject(SessionStore);
    const router = inject(Router);
    await session.whenResolved();
    const user = session.user();
    if (!user) return toLogin(router);
    if (user.roles.some((role) => roles.includes(role))) return true;
    return router.parseUrl(landingFor(user));
  };
}

/** Sign-in and sign-up pages: someone already signed in goes to the returnUrl or to their area. */
export const guestGuard: CanMatchFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.whenResolved();
  if (!session.isAuthenticated()) return true;
  const returnUrl = safeReturnUrl(router.currentNavigation()?.extractedUrl.queryParamMap.get('returnUrl'));
  return router.parseUrl(returnUrl ?? landingFor(session.user()));
};

/** `/`: send each person to the right place. */
export const landingGuard: CanMatchFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.whenResolved();
  return router.parseUrl(session.isAuthenticated() ? landingFor(session.user()) : authPaths.login);
};

/** The no-access page only makes sense for a signed-in user without an area. */
export const noAccessGuard: CanMatchFn = async () => {
  const session = inject(SessionStore);
  const router = inject(Router);
  await session.whenResolved();
  if (!session.isAuthenticated()) return toLogin(router);
  const landing = landingFor(session.user());
  return landing === areaPaths.noAccess || router.parseUrl(landing);
};
