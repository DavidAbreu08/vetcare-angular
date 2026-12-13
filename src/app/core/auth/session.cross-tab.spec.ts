import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { SessionStore } from './session.store';

@Component({ template: '' })
class Blank {}

const ok = <T>(result: T) => ({ status: 200, friendlyMessage: 'ok', success: true, result });
const session = (token: string, id: string) => ({
  accessToken: token,
  tokenType: 'Bearer',
  expiresIn: 900,
  user: { id, name: 'Ana', email: `${id}@example.com`, roles: ['CLIENT'], profilePictureUrl: null, mustChangePassword: false },
});
const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

/** Another tab is simulated by a second BroadcastChannel on the same name. */
describe.skipIf(typeof BroadcastChannel === 'undefined')('SessionStore across tabs', () => {
  let otherTab: BroadcastChannel;

  beforeEach(async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'auth/login', component: Blank },
          { path: 'tutor', component: Blank },
        ]),
      ],
    });
    otherTab = new BroadcastChannel('vetcare-auth');
    const store = TestBed.inject(SessionStore);
    const resolved = store.whenResolved();
    TestBed.inject(HttpTestingController).expectOne('/api/vetcare/auth/refresh').flush(ok(session('A', 'u1')));
    await resolved;
    await TestBed.inject(Router).navigateByUrl('/tutor');
  });

  afterEach(() => {
    otherTab.close();
    TestBed.inject(HttpTestingController).verify();
    TestBed.resetTestingModule();
  });

  it('signs out when another tab signs out', async () => {
    const store = TestBed.inject(SessionStore);
    otherTab.postMessage({ type: 'logout', from: 'other' });
    await wait();
    expect(store.status()).toBe('anonymous');
    expect(TestBed.inject(Router).url).toBe('/auth/login?reason=other-tab&returnUrl=%2Ftutor');
  });

  it('picks up the new session when another tab signs in as someone else', async () => {
    const store = TestBed.inject(SessionStore);
    otherTab.postMessage({ type: 'login', from: 'other', userId: 'u2' });
    await wait();
    TestBed.inject(HttpTestingController).expectOne('/api/vetcare/auth/refresh').flush(ok(session('B', 'u2')));
    await wait();
    expect(store.user()?.id).toBe('u2');
  });

  it('ignores a sign-in of the same user in another tab', async () => {
    otherTab.postMessage({ type: 'login', from: 'other', userId: 'u1' });
    await wait();
    TestBed.inject(HttpTestingController).expectNone('/api/vetcare/auth/refresh');
  });

  it('tells other tabs when it signs out', async () => {
    const received: unknown[] = [];
    otherTab.onmessage = (event) => received.push(event.data);
    const logout = TestBed.inject(SessionStore).logout({ navigate: false });
    await wait(0);
    TestBed.inject(HttpTestingController).expectOne('/api/vetcare/auth/logout').flush(null, { status: 204, statusText: '' });
    await logout;
    await wait();
    expect(received).toContainEqual(expect.objectContaining({ type: 'logout' }));
  });
});
