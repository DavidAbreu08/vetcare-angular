import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Only pages without user data are rendered ahead of time. Everything that depends on the session renders in
 * the browser: the server never holds the access token, so it could not render those pages correctly anyway.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'auth/login', renderMode: RenderMode.Prerender },
  { path: 'auth/register', renderMode: RenderMode.Prerender },
  { path: 'auth/forgot-password', renderMode: RenderMode.Prerender },
  // Reads a one-time token from the URL: browser only.
  { path: 'auth/reset-password', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Client },
];
