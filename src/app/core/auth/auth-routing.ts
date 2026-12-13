import { Router } from '@angular/router';
import { AuthRoleCode, AuthUser } from './auth.models';

/** Public authentication pages. reset-password is also the target of the backend's recovery and welcome emails. */
export const authPaths = {
  login: '/auth/login',
  register: '/auth/register',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
} as const;

/** One area per role (product vision v0.3). TODO(multi-org): areas become organization-scoped. */
export const areaPaths = {
  tutor: '/tutor',
  clinic: '/clinica',
  manage: '/gestao',
  account: '/conta',
  noAccess: '/sem-acesso',
} as const;

/** Role priority for the landing page; a person with several roles starts in the most operational area. */
const LANDING_BY_ROLE: ReadonlyArray<readonly [AuthRoleCode, string]> = [
  ['ADMIN', areaPaths.manage],
  ['EMPLOYEE', areaPaths.clinic],
  ['CLIENT', areaPaths.tutor],
];

export function landingFor(user: AuthUser | null): string {
  if (!user) return authPaths.login;
  for (const [role, path] of LANDING_BY_ROLE) if (user.roles.includes(role)) return path;
  return areaPaths.noAccess;
}

const PROTECTED_PREFIXES = Object.values(areaPaths);
const AUTH_PREFIX = '/auth/';
const MAX_RETURN_URL_LENGTH = 2048;

/** Paths that need a session. Used to decide whether ending a session must leave the current page. */
export function isProtectedUrl(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0] ?? '';
  return PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + '/'));
}

/**
 * Returns the URL only when it is a safe in-app path to go back to after signing in; otherwise null.
 * Rejects absolute and protocol-relative URLs, backslashes (browsers treat them as slashes), control
 * characters, over-long values and the auth pages themselves (to avoid loops).
 */
export function safeReturnUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_RETURN_URL_LENGTH) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (decoded.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(decoded)) return null;
  const sentinel = 'https://return-url.invalid';
  let parsed: URL;
  try {
    parsed = new URL(raw, sentinel);
  } catch {
    return null;
  }
  if (parsed.origin !== sentinel) return null;
  if (parsed.pathname === '/auth' || parsed.pathname.startsWith(AUTH_PREFIX)) return null;
  return parsed.pathname + parsed.search + parsed.hash;
}

/** The URL being viewed (or navigated to), as a returnUrl, when it is worth coming back to. */
export function currentReturnUrl(router: Router): string | null {
  const navigation = router.currentNavigation();
  const url = navigation?.finalUrl?.toString() ?? navigation?.extractedUrl?.toString() ?? router.url;
  return isProtectedUrl(url) ? safeReturnUrl(url) : null;
}
