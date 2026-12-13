import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authGuard, guestGuard, landingGuard, noAccessGuard, roleGuard } from './auth.guards';
import { AuthUser } from './auth.models';
import { SessionStore } from './session.store';

@Component({ template: '' })
class Blank {}

function fakeSession(user: AuthUser | null) {
  const current = signal(user);
  return {
    whenResolved: () => Promise.resolve(),
    isAuthenticated: () => current() !== null,
    user: () => current(),
  };
}

const user = (roles: AuthUser['roles']): AuthUser => ({
  id: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  roles,
  profilePictureUrl: null,
  mustChangePassword: false,
});

async function navigate(sessionUser: AuthUser | null, url: string): Promise<string> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: SessionStore, useValue: fakeSession(sessionUser) },
      provideRouter([
        { path: '', pathMatch: 'full', canMatch: [landingGuard], children: [] },
        { path: 'auth/login', canMatch: [guestGuard], component: Blank },
        { path: 'tutor', canMatch: [authGuard, roleGuard('CLIENT')], component: Blank },
        { path: 'clinica', canMatch: [authGuard, roleGuard('EMPLOYEE')], component: Blank },
        { path: 'gestao', canMatch: [authGuard, roleGuard('ADMIN')], component: Blank },
        { path: 'conta', canMatch: [authGuard], component: Blank },
        { path: 'sem-acesso', canMatch: [noAccessGuard], component: Blank },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  await router.navigateByUrl(url);
  return router.url;
}

describe('route guards', () => {
  it('send anonymous visitors to sign-in with a safe returnUrl', async () => {
    expect(await navigate(null, '/tutor?pet=1')).toBe('/auth/login?returnUrl=%2Ftutor%3Fpet%3D1');
    expect(await navigate(null, '/conta')).toBe('/auth/login?returnUrl=%2Fconta');
    expect(await navigate(null, '/')).toBe('/auth/login');
  });

  it('let users into their own area only', async () => {
    expect(await navigate(user(['CLIENT']), '/tutor')).toBe('/tutor');
    expect(await navigate(user(['CLIENT']), '/gestao')).toBe('/tutor');
    expect(await navigate(user(['EMPLOYEE']), '/tutor')).toBe('/clinica');
    expect(await navigate(user(['ADMIN', 'CLIENT']), '/tutor')).toBe('/tutor');
    expect(await navigate(user(['ADMIN']), '/conta')).toBe('/conta');
  });

  it('send signed-in users away from sign-in, honouring only safe return URLs', async () => {
    expect(await navigate(user(['CLIENT']), '/auth/login')).toBe('/tutor');
    expect(await navigate(user(['ADMIN']), '/auth/login?returnUrl=%2Fconta')).toBe('/conta');
    expect(await navigate(user(['ADMIN']), '/auth/login?returnUrl=https%3A%2F%2Fevil.example')).toBe('/gestao');
    expect(await navigate(user(['ADMIN']), '/auth/login?returnUrl=%2F%2Fevil.example')).toBe('/gestao');
  });

  it('route the landing page and accounts without roles', async () => {
    expect(await navigate(user(['EMPLOYEE']), '/')).toBe('/clinica');
    expect(await navigate(user([]), '/')).toBe('/sem-acesso');
    expect(await navigate(user([]), '/tutor')).toBe('/sem-acesso');
    expect(await navigate(user(['CLIENT']), '/sem-acesso')).toBe('/tutor');
  });
});
