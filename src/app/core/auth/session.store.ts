import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { DestroyRef, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, firstValueFrom, timeout } from 'rxjs';
import { ApiError, toApiError } from '../http/api-error';
import { AuthApi } from './auth-api';
import { AuthSession, AuthUser, LoginRequest, SessionEndReason, SessionStatus } from './auth.models';
import { authPaths, currentReturnUrl, isProtectedUrl } from './auth-routing';

interface SessionState {
  status: SessionStatus;
  user: AuthUser | null;
  accessToken: string | null;
  /** Epoch ms when the access token expires, measured with this browser's clock. */
  expiresAt: number;
}

type ChannelMessage =
  | { type: 'login'; from: string; userId: string }
  | { type: 'logout'; from: string };

export type SessionEvent = { type: 'started'; user: AuthUser } | { type: 'ended'; reason: SessionEndReason };

const ANONYMOUS: SessionState = { status: 'anonymous', user: null, accessToken: null, expiresAt: 0 };
const CHANNEL_NAME = 'vetcare-auth';
const REFRESH_LOCK = 'vetcare-auth-refresh';
/** Refresh this long before the access token expires. */
const REFRESH_AHEAD_MS = 60_000;
/** A token this close to expiry is refreshed before it is sent. */
const MIN_TOKEN_VALIDITY_MS = 15_000;
const MIN_TIMER_MS = 5_000;
const REQUEST_TIMEOUT_MS = 15_000;
const OFFLINE_RETRY_MS = 30_000;

/**
 * The browser session. The access token lives only in memory; the refresh token is an httpOnly cookie the
 * app never sees. Every refresh goes through one in-flight promise (per tab) under a Web Lock (across tabs),
 * so the rotating refresh cookie is never used twice at once.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly state = signal<SessionState>({ ...ANONYMOUS, status: 'unknown' });
  readonly status = computed(() => this.state().status);
  readonly user = computed(() => this.state().user);
  readonly isAuthenticated = computed(() => this.state().status === 'authenticated');
  /** True when the session could not be checked because the API was unreachable (not because it was invalid). */
  readonly restoreFailed = signal(false);

  private readonly events = new Subject<SessionEvent>();
  /** Session start and end, so data caches can clear themselves when the user changes. */
  readonly events$: Observable<SessionEvent> = this.events.asObservable();

  private readonly tabId = this.isBrowser && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random());
  private channel: BroadcastChannel | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight: Promise<string | null> | null = null;
  private resolved: Promise<void> | null = null;
  /** Bumped whenever the session is replaced or ended, so late responses of an older session are ignored. */
  private epoch = 0;

  constructor() {
    if (!this.isBrowser) return;
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event: MessageEvent<ChannelMessage>) => this.onChannelMessage(event.data);
    }
    const onVisible = () => {
      if (this.document.visibilityState === 'visible' && this.isAuthenticated() && this.tokenExpiresSoon()) {
        void this.refresh();
      }
    };
    const onOnline = () => {
      if (this.restoreFailed()) void this.restore();
    };
    this.document.addEventListener('visibilitychange', onVisible);
    this.document.defaultView?.addEventListener('online', onOnline);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisible);
      this.document.defaultView?.removeEventListener('online', onOnline);
      this.channel?.close();
      this.clearTimer();
    });
  }

  /**
   * Resolves once the initial session check has finished. On the server it resolves at once and the status
   * stays 'unknown': protected routes render only in the browser.
   */
  whenResolved(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    this.resolved ??= this.restore();
    return this.resolved;
  }

  /** Tries to resume the session from the refresh cookie. Safe to call again after a network failure. */
  async restore(): Promise<void> {
    if (!this.isBrowser) return;
    const token = await this.refresh().catch((error: unknown) => {
      // Unreachable API or server error: the session may still be valid, so the cookie is left alone.
      this.restoreFailed.set(true);
      if (this.status() === 'unknown') this.state.set(ANONYMOUS);
      if (!(error instanceof ApiError)) throw error;
      return null;
    });
    if (token) this.restoreFailed.set(false);
    else if (this.status() === 'unknown') this.state.set(ANONYMOUS);
  }

  /** The current access token, refreshed first if it is about to expire; null without a session. */
  async getAccessToken(): Promise<string | null> {
    if (!this.isBrowser) return null;
    if (this.status() === 'unknown') await this.whenResolved();
    if (!this.isAuthenticated()) return null;
    if (this.tokenExpiresSoon(MIN_TOKEN_VALIDITY_MS)) {
      return this.refresh().catch(() => this.state().accessToken);
    }
    return this.state().accessToken;
  }

  async login(credentials: LoginRequest): Promise<AuthUser> {
    await this.settleRefresh();
    const session = await firstValueFrom(this.api.login(credentials).pipe(timeout(REQUEST_TIMEOUT_MS))).catch(
      (error: unknown) => Promise.reject(toApiError(error)),
    );
    const user = this.applySession(session);
    this.post({ type: 'login', from: this.tabId, userId: user.id });
    return user;
  }

  /** Applies the fresh session returned by change-password (every other session was revoked). */
  adoptSession(session: AuthSession): AuthUser {
    const user = this.applySession(session);
    this.post({ type: 'login', from: this.tabId, userId: user.id });
    return user;
  }

  /**
   * Signs out. The server call is best effort: local state is always cleared, and other tabs follow.
   * `everywhere` revokes every session of the user on every device.
   */
  async logout(options: { everywhere?: boolean; navigate?: boolean } = {}): Promise<void> {
    await this.settleRefresh();
    const request = options.everywhere && this.isAuthenticated() ? this.api.logoutAll() : this.api.logout();
    await firstValueFrom(request.pipe(timeout(REQUEST_TIMEOUT_MS))).catch(() => undefined);
    this.end('logout', { navigate: options.navigate ?? true, broadcast: true, returnUrl: false });
  }

  /**
   * Single-flight refresh. Resolves with the new access token, or null when the session is no longer valid
   * (the session is then ended). Rejects with ApiError only when the API could not be reached.
   */
  refresh(): Promise<string | null> {
    if (!this.isBrowser) return Promise.resolve(null);
    this.refreshInFlight ??= this.withRefreshLock(() => this.doRefresh()).finally(() => {
      this.refreshInFlight = null;
    });
    return this.refreshInFlight;
  }

  /** Called by the interceptor after a 401: reuse a token another request already refreshed, or refresh now. */
  async refreshAfterUnauthorized(rejectedToken: string): Promise<string | null> {
    const current = this.state().accessToken;
    if (current && current !== rejectedToken && !this.tokenExpiresSoon(MIN_TOKEN_VALIDITY_MS)) return current;
    return this.refresh().catch(() => null);
  }

  /** Called by the interceptor when a request is rejected with a token that can no longer be renewed. */
  rejectToken(rejectedToken: string): void {
    if (this.state().accessToken === rejectedToken) this.end('expired', { navigate: true, broadcast: true });
  }

  private async doRefresh(): Promise<string | null> {
    const epoch = this.epoch;
    try {
      const session = await firstValueFrom(this.api.refresh().pipe(timeout(REQUEST_TIMEOUT_MS)));
      if (epoch !== this.epoch && this.status() === 'anonymous') {
        // Signed out while the refresh was in flight: do not resurrect the session.
        return null;
      }
      return this.applySession(session) && this.state().accessToken;
    } catch (error: unknown) {
      const apiError = toApiError(error);
      if (apiError.status === 401 || apiError.status === 403) {
        const wasAuthenticated = this.isAuthenticated();
        if (wasAuthenticated) this.end('expired', { navigate: true, broadcast: true });
        else this.state.set(ANONYMOUS);
        return null;
      }
      throw apiError;
    }
  }

  private applySession(session: AuthSession): AuthUser {
    if (!isValidSession(session)) {
      throw new ApiError(0, null, 'Invalid session response');
    }
    const previous = this.state().user;
    const expiresAt = Date.now() + session.expiresIn * 1000;
    if (previous && previous.id !== session.user.id) {
      this.epoch++;
      this.events.next({ type: 'ended', reason: 'other-tab' });
    }
    this.state.set({ status: 'authenticated', user: session.user, accessToken: session.accessToken, expiresAt });
    this.restoreFailed.set(false);
    if (!previous || previous.id !== session.user.id) this.events.next({ type: 'started', user: session.user });
    this.scheduleRefresh(expiresAt);
    return session.user;
  }

  private end(
    reason: SessionEndReason,
    options: { navigate: boolean; broadcast: boolean; returnUrl?: boolean },
  ): void {
    const wasAuthenticated = this.isAuthenticated();
    this.epoch++;
    this.clearTimer();
    this.state.set(ANONYMOUS);
    if (options.broadcast) this.post({ type: 'logout', from: this.tabId });
    if (wasAuthenticated) this.events.next({ type: 'ended', reason });
    // An explicit logout always goes to sign-in; otherwise only leave pages that need a session.
    const mustLeave = reason === 'logout' || isProtectedUrl(this.router.url);
    if (options.navigate && this.isBrowser && mustLeave) {
      const returnUrl = options.returnUrl === false ? null : currentReturnUrl(this.router);
      void this.router.navigate([authPaths.login], {
        queryParams: { reason: reason === 'logout' ? null : reason, returnUrl },
        replaceUrl: true,
      });
    }
  }

  private onChannelMessage(message: ChannelMessage): void {
    if (!message || message.from === this.tabId) return;
    if (message.type === 'logout') {
      if (this.isAuthenticated()) this.end('other-tab', { navigate: true, broadcast: false });
      return;
    }
    if (message.type === 'login' && this.state().user?.id !== message.userId) {
      // Another tab signed in (possibly as someone else): the shared cookie now belongs to that session.
      void this.refresh()
        .then((token) => {
          if (token) void this.router.navigateByUrl('/', { replaceUrl: true });
        })
        .catch(() => undefined);
    }
  }

  private scheduleRefresh(expiresAt: number): void {
    this.startTimer(Math.max(MIN_TIMER_MS, expiresAt - Date.now() - REFRESH_AHEAD_MS));
  }

  private startTimer(delayMs: number): void {
    this.clearTimer();
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      void this.refresh().catch(() => {
        // API unreachable: try again shortly. The current token keeps working until it really expires.
        if (this.isAuthenticated()) this.startTimer(OFFLINE_RETRY_MS);
      });
    }, delayMs);
  }

  private clearTimer(): void {
    if (this.refreshTimer !== null) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
  }

  private tokenExpiresSoon(withinMs = REFRESH_AHEAD_MS): boolean {
    const { accessToken, expiresAt } = this.state();
    return !accessToken || expiresAt - Date.now() <= withinMs;
  }

  /** Waits for an in-flight refresh so login/logout never race with a cookie rotation. */
  private async settleRefresh(): Promise<void> {
    if (this.refreshInFlight) await this.refreshInFlight.catch(() => undefined);
  }

  private withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
    const locks = this.isBrowser ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
    return locks ? locks.request(REFRESH_LOCK, { mode: 'exclusive' }, task) : task();
  }

  private post(message: ChannelMessage): void {
    try {
      this.channel?.postMessage(message);
    } catch {
      // A closed channel is not an error worth surfacing.
    }
  }
}

function isValidSession(session: unknown): session is AuthSession {
  if (!session || typeof session !== 'object') return false;
  const s = session as Partial<AuthSession>;
  const user = s.user as Partial<AuthUser> | undefined;
  return (
    typeof s.accessToken === 'string' &&
    s.accessToken.length > 0 &&
    typeof s.expiresIn === 'number' &&
    Number.isFinite(s.expiresIn) &&
    s.expiresIn > 0 &&
    !!user &&
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    Array.isArray(user.roles)
  );
}
