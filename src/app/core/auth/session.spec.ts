import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthSession, AuthUser } from './auth.models';
import { SessionStore } from './session.store';

@Component({ template: '' })
class Blank {}

const API = '/api/vetcare';
const user = (id = 'u1', roles: AuthUser['roles'] = ['CLIENT']): AuthUser => ({
  id,
  name: 'Ana',
  email: `${id}@example.com`,
  roles,
  profilePictureUrl: null,
  mustChangePassword: false,
});
const session = (token: string, u = user(), expiresIn = 900): AuthSession => ({
  accessToken: token,
  tokenType: 'Bearer',
  expiresIn,
  user: u,
});
const ok = <T>(result: T, status = 200) => ({ status, friendlyMessage: 'ok', success: true, result });
const fail = (status: number, errorMetadata: string) => ({
  body: { status, friendlyMessage: 'x', success: false, result: null, errorMetadata },
  opts: { status, statusText: 'x' },
});

/** Lets pending promise callbacks (and the requests they start) run. */
const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      provideRouter([
        { path: 'auth/login', component: Blank },
        { path: 'tutor', component: Blank },
        { path: 'public', component: Blank },
      ]),
    ],
  });
  return {
    store: TestBed.inject(SessionStore),
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
    router: TestBed.inject(Router),
  };
}

function expectRefresh(backend: HttpTestingController): TestRequest {
  const req = backend.expectOne(`${API}/auth/refresh`);
  expect(req.request.method).toBe('POST');
  expect(req.request.withCredentials).toBe(true);
  expect(req.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
  expect(req.request.headers.has('Authorization')).toBe(false);
  return req;
}

async function signedIn(token = 'A') {
  const ctx = setup();
  const resolved = ctx.store.whenResolved();
  expectRefresh(ctx.backend).flush(ok(session(token)));
  await resolved;
  return ctx;
}

beforeEach(() => TestBed.resetTestingModule());
afterEach(() => {
  try {
    TestBed.inject(HttpTestingController).verify();
  } finally {
    TestBed.resetTestingModule();
  }
});

describe('SessionStore: restoring the session', () => {
  it('becomes authenticated from the refresh cookie', async () => {
    const { store } = await signedIn('A');
    expect(store.status()).toBe('authenticated');
    expect(store.user()?.id).toBe('u1');
  });

  it('becomes anonymous when the cookie is missing or invalid (401)', async () => {
    const { store, backend } = setup();
    const resolved = store.whenResolved();
    const { body, opts } = fail(401, 'UNAUTHORIZED');
    expectRefresh(backend).flush(body, opts);
    await resolved;
    expect(store.status()).toBe('anonymous');
    expect(store.restoreFailed()).toBe(false);
  });

  it('stays recoverable when the API is unreachable, without clearing anything', async () => {
    const { store, backend } = setup();
    const resolved = store.whenResolved();
    expectRefresh(backend).error(new ProgressEvent('error'));
    await resolved;
    expect(store.status()).toBe('anonymous');
    expect(store.restoreFailed()).toBe(true);

    const retry = store.restore();
    expectRefresh(backend).flush(ok(session('B')));
    await retry;
    expect(store.status()).toBe('authenticated');
    expect(store.restoreFailed()).toBe(false);
  });

  it('rejects a malformed session response', async () => {
    const { store, backend } = setup();
    const resolved = store.whenResolved();
    expectRefresh(backend).flush(ok({ accessToken: '', expiresIn: 900, user: null }));
    await resolved;
    expect(store.status()).toBe('anonymous');
  });

  it('only checks the session once, however many callers wait for it', async () => {
    const { store, backend } = setup();
    const all = Promise.all([store.whenResolved(), store.whenResolved(), store.getAccessToken()]);
    expectRefresh(backend).flush(ok(session('A')));
    const [, , token] = await all;
    expect(token).toBe('A');
  });
});

describe('auth interceptor', () => {
  it('sends the access token, credentials and CSRF header to the API only', async () => {
    const { http, backend } = await signedIn('A');
    void firstValueFrom(http.get(`${API}/animals`));
    void firstValueFrom(http.get('https://elsewhere.example/api/vetcare/animals'));
    await flushMicrotasks();

    const api = backend.expectOne(`${API}/animals`);
    expect(api.request.headers.get('Authorization')).toBe('Bearer A');
    expect(api.request.withCredentials).toBe(true);
    expect(api.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    api.flush(ok([]));

    const other = backend.expectOne('https://elsewhere.example/api/vetcare/animals');
    expect(other.request.headers.has('Authorization')).toBe(false);
    expect(other.request.withCredentials).toBe(false);
    expect(other.request.headers.has('X-Requested-With')).toBe(false);
    other.flush({});
  });

  it('never sends the access token to public auth routes', async () => {
    const { store, backend } = await signedIn('A');
    void store.login({ email: 'ana@example.com', password: 'x' });
    await flushMicrotasks();
    const login = backend.expectOne(`${API}/auth/login`);
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush(ok(session('B')));
  });

  it('refreshes once and retries every request that got a 401 at the same time', async () => {
    const { http, backend, store } = await signedIn('A');
    const results = Promise.all([
      firstValueFrom(http.get(`${API}/one`)),
      firstValueFrom(http.get(`${API}/two`)),
      firstValueFrom(http.get(`${API}/three`)),
    ]);
    await flushMicrotasks();
    const { body, opts } = fail(401, 'UNAUTHORIZED');
    for (const path of ['one', 'two', 'three']) backend.expectOne(`${API}/${path}`).flush(body, opts);
    await flushMicrotasks();

    expectRefresh(backend).flush(ok(session('B')));
    await flushMicrotasks();
    for (const path of ['one', 'two', 'three']) {
      const retry = backend.expectOne(`${API}/${path}`);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer B');
      retry.flush(ok(path));
    }
    expect((await results).map((r) => (r as { result: string }).result)).toEqual(['one', 'two', 'three']);
    expect(store.status()).toBe('authenticated');
  });

  it('ends the session when the refresh is rejected, and goes to sign-in with the return URL', async () => {
    const { http, backend, store, router } = await signedIn('A');
    await router.navigateByUrl('/tutor');
    const request = firstValueFrom(http.get(`${API}/one`));
    await flushMicrotasks();
    const unauthorized = fail(401, 'UNAUTHORIZED');
    backend.expectOne(`${API}/one`).flush(unauthorized.body, unauthorized.opts);
    await flushMicrotasks();
    expectRefresh(backend).flush(unauthorized.body, unauthorized.opts);

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(store.status()).toBe('anonymous');
    await flushMicrotasks();
    expect(router.url).toBe('/auth/login?reason=expired&returnUrl=%2Ftutor');
  });

  it('ends the session when the retried request is rejected again (no loop)', async () => {
    const { http, backend, store } = await signedIn('A');
    const request = firstValueFrom(http.get(`${API}/one`));
    await flushMicrotasks();
    const unauthorized = fail(401, 'UNAUTHORIZED');
    backend.expectOne(`${API}/one`).flush(unauthorized.body, unauthorized.opts);
    await flushMicrotasks();
    expectRefresh(backend).flush(ok(session('B')));
    await flushMicrotasks();
    backend.expectOne(`${API}/one`).flush(unauthorized.body, unauthorized.opts);

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(store.status()).toBe('anonymous');
    backend.expectNone(`${API}/auth/refresh`);
  });

  it('passes other errors through untouched', async () => {
    const { http, backend, store } = await signedIn('A');
    const request = firstValueFrom(http.get(`${API}/one`));
    await flushMicrotasks();
    const forbidden = fail(403, 'FORBIDDEN');
    backend.expectOne(`${API}/one`).flush(forbidden.body, forbidden.opts);
    await expect(request).rejects.toMatchObject({ status: 403 });
    expect(store.status()).toBe('authenticated');
    backend.expectNone(`${API}/auth/refresh`);
  });

  it('refreshes before sending a token that is about to expire', async () => {
    const ctx = setup();
    const resolved = ctx.store.whenResolved();
    expectRefresh(ctx.backend).flush(ok(session('A', user(), 10)));
    await resolved;

    void firstValueFrom(ctx.http.get(`${API}/one`));
    await flushMicrotasks();
    expectRefresh(ctx.backend).flush(ok(session('B')));
    await flushMicrotasks();
    const req = ctx.backend.expectOne(`${API}/one`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer B');
    req.flush(ok(null));
  });
});

describe('SessionStore: sign-in and sign-out', () => {
  it('signs in and exposes the user', async () => {
    const { store, backend } = setup();
    const resolved = store.whenResolved();
    const unauthorized = fail(401, 'UNAUTHORIZED');
    expectRefresh(backend).flush(unauthorized.body, unauthorized.opts);
    await resolved;

    const login = store.login({ email: 'ana@example.com', password: 'secret' });
    await flushMicrotasks();
    const req = backend.expectOne(`${API}/auth/login`);
    expect(req.request.body).toEqual({ email: 'ana@example.com', password: 'secret' });
    expect(req.request.withCredentials).toBe(true);
    req.flush(ok(session('A', user('u1', ['ADMIN']))));
    expect((await login).roles).toEqual(['ADMIN']);
    expect(store.isAuthenticated()).toBe(true);
  });

  it('turns a failed sign-in into an ApiError and stays anonymous', async () => {
    const { store, backend } = setup();
    const resolved = store.whenResolved();
    const unauthorized = fail(401, 'UNAUTHORIZED');
    expectRefresh(backend).flush(unauthorized.body, unauthorized.opts);
    await resolved;

    const login = store.login({ email: 'ana@example.com', password: 'wrong' });
    await flushMicrotasks();
    backend.expectOne(`${API}/auth/login`).flush(unauthorized.body, unauthorized.opts);
    await expect(login).rejects.toMatchObject({ name: 'ApiError', status: 401, errorMetadata: 'UNAUTHORIZED' });
    expect(store.status()).toBe('anonymous');
  });

  it('signs out locally even when the server cannot be reached', async () => {
    const { store, backend, router } = await signedIn('A');
    await router.navigateByUrl('/tutor');
    const logout = store.logout();
    await flushMicrotasks();
    const req = backend.expectOne(`${API}/auth/logout`);
    expect(req.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    req.error(new ProgressEvent('error'));
    await logout;
    await flushMicrotasks();
    expect(store.status()).toBe('anonymous');
    expect(router.url).toBe('/auth/login');
  });

  it('signs out everywhere with the access token', async () => {
    const { store, backend } = await signedIn('A');
    const logout = store.logout({ everywhere: true, navigate: false });
    await flushMicrotasks();
    const req = backend.expectOne(`${API}/auth/logout-all`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer A');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await logout;
    expect(store.status()).toBe('anonymous');
  });

  it('waits for an in-flight refresh before signing out, so the session is not revived', async () => {
    const { store, backend } = await signedIn('A');
    const refresh = store.refresh();
    const logout = store.logout({ navigate: false });
    await flushMicrotasks();
    backend.expectNone(`${API}/auth/logout`);
    expectRefresh(backend).flush(ok(session('B')));
    await refresh;
    await flushMicrotasks();
    backend.expectOne(`${API}/auth/logout`).flush(null, { status: 204, statusText: 'No Content' });
    await logout;
    expect(store.status()).toBe('anonymous');
  });

  it('does not leave a public page when a session ends elsewhere', async () => {
    const { store, router } = await signedIn('A');
    await router.navigateByUrl('/public');
    store.rejectToken('A');
    await flushMicrotasks();
    expect(store.status()).toBe('anonymous');
    expect(router.url).toBe('/public');
  });

  it('applies the session returned by change-password', async () => {
    const { store } = await signedIn('A');
    store.adoptSession(session('C'));
    expect(await store.getAccessToken()).toBe('C');
  });
});
