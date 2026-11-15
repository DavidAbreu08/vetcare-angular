import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import {
  BehaviorSubject,
  catchError,
  Observable,
  shareReplay,
  Subject,
  takeUntil,
  tap,
  throwError,
} from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { AuthApiService } from '../../features/users/data-access/auth-api.service';
import { UsersApiService } from '../../features/users/data-access/users-api.service';
import { User, UserRole } from '../../features/users/models/user.model';
import { LoginInterface } from './interfaces/login.interface';
import { RegisterInterface } from './interfaces/register.interface';
import { ForgotPasswordInterface } from './interfaces/forgot-password.interface';
import { ResetPasswordInterface } from './interfaces/reset-password.interface';

/** Application session. One profile request is shared by guards, navigation and views. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly profileSubject = new BehaviorSubject<User | null>(null);
  readonly profile$ = this.profileSubject.asObservable();
  private readonly sessionChanges = new Subject<void>();
  readonly sessionChanges$ = this.sessionChanges.asObservable();
  private profileRequest?: Observable<User>;
  private readonly profileCancelled = new Subject<void>();
  constructor(
    @Inject(PLATFORM_ID) private readonly platformId: object,
    private readonly api: AuthApiService,
    private readonly users: UsersApiService,
  ) {}
  get currentUser() {
    return this.profileSubject.value;
  }
  login(dto: LoginInterface) {
    return this.api.login(dto).pipe(
      tap((response) => {
        this.resetSession();
        if (isPlatformBrowser(this.platformId))
          localStorage.setItem('token', response.token);
      }),
    );
  }
  logout(): void {
    if (isPlatformBrowser(this.platformId)) localStorage.removeItem('token');
    this.resetSession();
  }
  private resetSession(): void {
    this.profileRequest = undefined;
    this.profileSubject.next(null);
    this.profileCancelled.next();
    this.sessionChanges.next();
  }
  invalidateProfile(): void {
    this.profileRequest = undefined;
    this.profileCancelled.next();
  }
  getProfile(force = false): Observable<User> {
    if (!this.isLoggedIn())
      return throwError(() => new Error('Authentication required'));
    if (force) this.invalidateProfile();
    if (!this.profileRequest) {
      this.profileRequest = this.users.profile().pipe(
        takeUntil(this.profileCancelled),
        tap((profile) => this.profileSubject.next(profile)),
        catchError((error) => {
          this.profileRequest = undefined;
          return throwError(() => error);
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.profileRequest;
  }
  getToken(): string | null {
    return isPlatformBrowser(this.platformId)
      ? localStorage.getItem('token')
      : null;
  }
  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const { exp } = jwtDecode(token);
      return (
        typeof exp === 'number' &&
        Number.isFinite(exp) &&
        Date.now() < exp * 1000
      );
    } catch {
      return false;
    }
  }
  landingPage(role = this.currentUser?.role): string {
    return role === UserRole.Admin
      ? '/admin/dashboard'
      : role === UserRole.Employee
        ? '/employee/dashboard'
        : '/client/appointments';
  }
  register(dto: RegisterInterface) {
    return this.api.register(dto);
  }
  checkEmailExists(email: string) {
    return this.api.checkEmail(email);
  }
  forgotPassword(dto: ForgotPasswordInterface) {
    return this.api.forgot(dto);
  }
  resetPassword(dto: ResetPasswordInterface) {
    return this.api.reset(dto);
  }
}
