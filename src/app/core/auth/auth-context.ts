import { HttpContextToken } from '@angular/common/http';

/**
 * How the auth interceptor treats a request to the API:
 * - 'bearer' (default): attach the access token; on 401 refresh once and retry once.
 * - 'bearer-no-retry': attach the access token; a 401 ends the session without retrying (state-changing auth calls).
 * - 'public': never attach the access token (login, sign-up, password recovery, policy).
 * - 'cookie': no access token; the refresh cookie authenticates it and the CSRF header is required.
 */
export type AuthRequestKind = 'bearer' | 'bearer-no-retry' | 'public' | 'cookie';

export const AUTH_REQUEST = new HttpContextToken<AuthRequestKind>(() => 'bearer');

/** Set on the single retry after a refresh, so a request is never retried twice. */
export const AUTH_RETRIED = new HttpContextToken<boolean>(() => false);
