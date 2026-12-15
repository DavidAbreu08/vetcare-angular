import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { ApiError, parseRetryAfter, toApiError } from './api-error';
import { TestBed } from '@angular/core/testing';
import { I18n } from '../i18n/i18n';
import { isApiRequest } from './api-url';
import { waitText } from './wait-text';

describe('parseRetryAfter', () => {
  it('reads seconds and HTTP dates', () => {
    expect(parseRetryAfter('120')).toBe(120);
    expect(parseRetryAfter(new Date(10_000 + 30_000).toUTCString(), 10_000)).toBe(30);
  });
  it('ignores missing or invalid values', () => {
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter('soon')).toBeNull();
  });
});

describe('toApiError', () => {
  it('maps the error envelope and Retry-After', () => {
    const error = toApiError(
      new HttpErrorResponse({
        status: 429,
        error: { status: 429, success: false, result: null, friendlyMessage: 'Slow down', errorMetadata: 'TOO_MANY_REQUESTS' },
        headers: new HttpHeaders({ 'Retry-After': '42' }),
      }),
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(429);
    expect(error.errorMetadata).toBe('TOO_MANY_REQUESTS');
    expect(error.friendlyMessage).toBe('Slow down');
    expect(error.retryAfterSeconds).toBe(42);
    expect(error.isRateLimited).toBe(true);
  });
  it('treats unknown metadata and non-JSON bodies safely', () => {
    const error = toApiError(new HttpErrorResponse({ status: 502, error: '<html>' }));
    expect(error.errorMetadata).toBeNull();
    expect(error.isServerError).toBe(true);
    expect(toApiError(new HttpErrorResponse({ status: 0 })).isNetworkError).toBe(true);
    expect(toApiError(new Error('boom')).status).toBe(0);
  });
});

describe('waitText', () => {
  it('uses seconds for short waits and whole minutes, rounded up, for long ones', () => {
    const i18n = TestBed.inject(I18n);
    i18n.setLang('pt');
    expect(waitText(45, i18n)).toBe('45 s');
    expect(waitText(90, i18n)).toBe('90 s');
    expect(waitText(91, i18n)).toBe('2 min');
    expect(waitText(3400, i18n)).toBe('57 min');
  });
});

describe('isApiRequest', () => {
  const origin = 'https://app.vetcare.test';
  it('matches relative and same-origin API URLs', () => {
    expect(isApiRequest('/api/vetcare/auth/me', '/api/vetcare', origin)).toBe(true);
    expect(isApiRequest(`${origin}/api/vetcare/users`, '/api/vetcare', origin)).toBe(true);
    expect(isApiRequest('/api/vetcare', '/api/vetcare', origin)).toBe(true);
  });
  it('never matches other hosts or look-alike paths', () => {
    expect(isApiRequest('https://evil.test/api/vetcare/auth/me', '/api/vetcare', origin)).toBe(false);
    expect(isApiRequest('//evil.test/api/vetcare/x', '/api/vetcare', origin)).toBe(false);
    expect(isApiRequest('/api/vetcare-other/x', '/api/vetcare', origin)).toBe(false);
    expect(isApiRequest('/assets/i18n.json', '/api/vetcare', origin)).toBe(false);
  });
  it('supports an absolute API base on another origin', () => {
    expect(isApiRequest('https://api.vetcare.test/api/vetcare/x', 'https://api.vetcare.test/api/vetcare', origin)).toBe(true);
    expect(isApiRequest('/api/vetcare/x', 'https://api.vetcare.test/api/vetcare', origin)).toBe(false);
  });
});
