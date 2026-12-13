import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl.replace(/\/+$/, ''),
});

/**
 * True only for requests to the VetCare API: the same path prefix, and either relative or on the page's own
 * origin. A third-party URL that merely contains the prefix never matches, so credentials never leak to it.
 */
export function isApiRequest(url: string, apiBaseUrl: string, pageOrigin: string | null): boolean {
  let pathname: string;
  try {
    const base = pageOrigin ?? 'http://ssr.invalid';
    const parsed = new URL(url, base);
    const apiOrigin = new URL(apiBaseUrl, base).origin;
    if (parsed.origin !== apiOrigin) return false;
    pathname = parsed.pathname;
  } catch {
    return false;
  }
  const apiPath = new URL(apiBaseUrl, 'http://x.invalid').pathname.replace(/\/+$/, '');
  return pathname === apiPath || pathname.startsWith(apiPath + '/');
}
