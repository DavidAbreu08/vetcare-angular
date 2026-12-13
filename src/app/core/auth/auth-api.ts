import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiEnvelope, expectNoContent, unwrapResult } from '../http/api-envelope';
import { API_BASE_URL } from '../http/api-url';
import { AUTH_REQUEST, AuthRequestKind } from './auth-context';
import {
  AuthSession,
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
  PasswordPolicy,
  RegisterRequest,
  ResetPasswordRequest,
} from './auth.models';

/** One method per authentication operation of the VetCare API contract. Only SessionStore and auth pages use it. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  private ctx(kind: AuthRequestKind): { context: HttpContext } {
    return { context: new HttpContext().set(AUTH_REQUEST, kind) };
  }

  login(body: LoginRequest): Observable<AuthSession> {
    return this.http
      .post<ApiEnvelope<AuthSession>>(`${this.base}/auth/login`, body, this.ctx('public'))
      .pipe(unwrapResult());
  }

  /** Uses the httpOnly refresh cookie; rotates it on success. */
  refresh(): Observable<AuthSession> {
    return this.http
      .post<ApiEnvelope<AuthSession>>(`${this.base}/auth/refresh`, null, this.ctx('cookie'))
      .pipe(unwrapResult());
  }

  /** Revokes this browser's session and clears the cookie. Idempotent (204). */
  logout(): Observable<void> {
    return this.http.post(`${this.base}/auth/logout`, null, this.ctx('cookie')).pipe(expectNoContent());
  }

  /** Revokes every session of the user on every device. */
  logoutAll(): Observable<void> {
    return this.http.post(`${this.base}/auth/logout-all`, null, this.ctx('bearer-no-retry')).pipe(expectNoContent());
  }

  me(): Observable<AuthUser> {
    return this.http.get<ApiEnvelope<AuthUser>>(`${this.base}/auth/me`).pipe(unwrapResult());
  }

  passwordPolicy(): Observable<PasswordPolicy> {
    return this.http
      .get<ApiEnvelope<PasswordPolicy>>(`${this.base}/auth/password-policy`, this.ctx('public'))
      .pipe(unwrapResult());
  }

  /** Revokes every session and returns a fresh one for this browser. Wrong current password is 400, not 401. */
  changePassword(body: ChangePasswordRequest): Observable<AuthSession> {
    return this.http
      .post<ApiEnvelope<AuthSession>>(`${this.base}/auth/change-password`, body, this.ctx('bearer-no-retry'))
      .pipe(unwrapResult());
  }

  /** Always 202 with a generic answer, whether the account exists or not. */
  forgotPassword(email: string): Observable<void> {
    return this.http
      .post(`${this.base}/auth/forgot-password`, { email }, this.ctx('public'))
      .pipe(expectNoContent());
  }

  /** Also completes the first password of staff-created accounts (welcome link). Revokes every session. */
  resetPassword(body: ResetPasswordRequest): Observable<void> {
    return this.http.put(`${this.base}/auth/reset-password`, body, this.ctx('public')).pipe(expectNoContent());
  }

  /** Public sign-up of a tutor. Does not sign in. */
  register(body: RegisterRequest): Observable<void> {
    return this.http.post(`${this.base}/users`, body, this.ctx('public')).pipe(expectNoContent());
  }
}
