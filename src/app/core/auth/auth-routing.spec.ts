import { AuthUser } from './auth.models';
import { isProtectedUrl, landingFor, safeReturnUrl } from './auth-routing';

const user = (roles: AuthUser['roles']): AuthUser => ({
  id: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  roles,
  profilePictureUrl: null,
  mustChangePassword: false,
});

describe('safeReturnUrl', () => {
  it.each([
    ['/tutor', '/tutor'],
    ['/clinica/hoje?x=1#y', '/clinica/hoje?x=1#y'],
    ['/conta', '/conta'],
  ])('accepts in-app path %s', (raw, expected) => {
    expect(safeReturnUrl(raw)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    42,
    '',
    'tutor',
    'https://evil.example/tutor',
    '//evil.example',
    '/\\evil.example',
    '/%2F%2Fevil.example',
    '/%5Cevil.example',
    '\\\\evil.example',
    'javascript:alert(1)',
    '/tutor\u0000',
    '/tutor\nx',
    '/auth/login',
    '/auth',
    '/auth/reset-password?token=abc',
    '/' + 'a'.repeat(3000),
    '/%E0%A4%A',
  ])('rejects %s', (raw) => {
    expect(safeReturnUrl(raw)).toBeNull();
  });
});

describe('landingFor', () => {
  it('uses role priority ADMIN > EMPLOYEE > CLIENT', () => {
    expect(landingFor(user(['CLIENT', 'ADMIN']))).toBe('/gestao');
    expect(landingFor(user(['EMPLOYEE', 'CLIENT']))).toBe('/clinica');
    expect(landingFor(user(['CLIENT']))).toBe('/tutor');
  });
  it('sends a user without roles to the no-access page and no user to sign-in', () => {
    expect(landingFor(user([]))).toBe('/sem-acesso');
    expect(landingFor(null)).toBe('/auth/login');
  });
});

describe('isProtectedUrl', () => {
  it('detects area paths only', () => {
    expect(isProtectedUrl('/tutor')).toBe(true);
    expect(isProtectedUrl('/gestao/equipa?x=1')).toBe(true);
    expect(isProtectedUrl('/tutorial')).toBe(false);
    expect(isProtectedUrl('/auth/login')).toBe(false);
    expect(isProtectedUrl('/')).toBe(false);
  });
});
