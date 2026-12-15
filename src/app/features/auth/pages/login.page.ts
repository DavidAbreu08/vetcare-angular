import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { map } from 'rxjs';
import { authPaths, landingFor, safeReturnUrl } from '../../../core/auth/auth-routing';
import { SessionStore } from '../../../core/auth/session.store';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { createCooldown } from '../../../core/http/cooldown';
import { genericErrorMessage } from '../../../core/http/error-message';
import { waitText } from '../../../core/http/wait-text';
import { I18n, MessageKey, injectT } from '../../../core/i18n/i18n';
import { AuthLayout } from '../ui/auth-layout';
import { emailValidator, normalizeEmail, revealErrors } from '../ui/form-utils';
import { PasswordToggle } from '../ui/password-input';
import { PasswordVisibility } from '../ui/password-visibility';

const REASONS: Record<string, MessageKey> = {
  expired: 'auth.login.reason.expired',
  'other-tab': 'auth.login.reason.other-tab',
  'password-changed': 'auth.login.reason.password-changed',
  'password-reset': 'auth.login.reason.password-reset',
  registered: 'auth.login.reason.registered',
};

@Component({
  selector: 'vc-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthLayout,
    HlmFieldImports,
    HlmInput,
    HlmButton,
    HlmSpinner,
    HlmAlertImports,
    PasswordVisibility,
    PasswordToggle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-auth-layout [heading]="t('auth.login.title')" [subtitle]="t('auth.login.subtitle')">
      @if (reasonMessage(); as message) {
        <div hlmAlert class="mb-5 border-transparent bg-brand-soft text-brand-on-soft" role="status">
          <p hlmAlertDescription class="text-current">{{ message }}</p>
        </div>
      }
      @if (session.restoreFailed()) {
        <div hlmAlert class="mb-5 border-transparent bg-accent-soft text-on-accent-soft" role="status">
          <p hlmAlertDescription class="text-current">{{ t('auth.login.restoreFailed') }}</p>
          <button hlmBtn variant="outline" size="sm" type="button" class="mt-2 justify-self-start" (click)="retryRestore()">
            {{ t('common.retry') }}
          </button>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid gap-5" [attr.aria-busy]="busy()">
        <div hlmField>
          <label hlmFieldLabel for="login-email">{{ t('common.email') }}</label>
          <input
            hlmInput
            id="login-email"
            type="email"
            formControlName="email"
            autocomplete="username"
            inputmode="email"
            autocapitalize="off"
            spellcheck="false"
            maxlength="255"
            required
          />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="email">{{ t('common.invalidEmail') }}</hlm-field-error>
        </div>

        <div hlmField>
          <div class="flex items-baseline justify-between gap-3">
            <label hlmFieldLabel for="login-password">{{ t('common.password') }}</label>
            <a class="text-small font-semibold text-brand-on-soft hover:underline" [routerLink]="paths.forgotPassword">
              {{ t('auth.login.forgot') }}
            </a>
          </div>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pw="vcPasswordVisibility"
              id="login-password"
              formControlName="password"
              autocomplete="current-password"
              maxlength="1024"
              class="pr-11"
              required
            />
            <vc-password-toggle [for]="pw" />
          </div>
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
        </div>

        @if (error(); as message) {
          <div hlmAlert variant="destructive" aria-live="assertive">
            <p hlmAlertDescription>{{ message }}</p>
            @if (cooldown.remaining() > 0) {
              <a class="mt-1 text-small font-bold underline" [routerLink]="paths.forgotPassword">
                {{ t('auth.login.recoverWhileWaiting') }}
              </a>
            }
          </div>
        }

        <button hlmBtn size="block" type="submit" [disabled]="busy() || cooldown.remaining() > 0">
          @if (busy()) {
            <hlm-spinner [aria-label]="t('auth.login.submitting')" />
            {{ t('auth.login.submitting') }}
          } @else {
            {{ t('auth.login.submit') }}
          }
        </button>
      </form>

      <p class="mt-6 text-center text-body text-ink-muted">
        {{ t('auth.login.noAccount') }}
        <a class="font-bold text-brand-on-soft hover:underline" [routerLink]="paths.register">{{ t('auth.login.register') }}</a>
      </p>
    </vc-auth-layout>
  `,
})
export class LoginPage {
  protected readonly t = injectT();
  protected readonly session = inject(SessionStore);
  protected readonly paths = authPaths;
  protected readonly cooldown = createCooldown();
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, emailValidator]],
    password: ['', [Validators.required]],
  });
  protected readonly busy = signal(false);
  private readonly failure = signal<ApiError | null>(null);

  private readonly reason = toSignal(this.route.queryParamMap.pipe(map((q) => q.get('reason'))), { initialValue: null });
  protected readonly reasonMessage = computed(() => {
    const key = this.reason();
    return key && key in REASONS && !this.failure() ? this.t(REASONS[key]!) : null;
  });

  protected readonly error = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
    if (failure.status === 401 || failure.status === 400) return this.t('auth.login.invalidCredentials');
    if (failure.isRateLimited && this.cooldown.remaining() > 0) {
      return this.t('errors.rateLimited', { wait: waitText(this.cooldown.remaining(), this.i18n) });
    }
    return genericErrorMessage(failure, this.i18n);
  });

  constructor() {
    const email = (this.router.currentNavigation()?.extras.state as { email?: unknown } | undefined)?.email;
    if (typeof email === 'string') this.form.controls.email.setValue(email);
  }

  protected async submit(): Promise<void> {
    if (this.busy() || this.cooldown.remaining() > 0) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const { email, password } = this.form.getRawValue();
    try {
      const user = await this.session.login({ email: normalizeEmail(email), password });
      const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
      await this.router.navigateByUrl(returnUrl ?? landingFor(user), { replaceUrl: true });
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.failure.set(apiError);
      if (apiError.isRateLimited) this.cooldown.start(apiError.retryAfterSeconds ?? 30);
      if (apiError.status === 401) {
        this.form.controls.password.reset('');
        queueMicrotask(() => this.host.nativeElement.querySelector<HTMLInputElement>('#login-password')?.focus());
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async retryRestore(): Promise<void> {
    await this.session.restore();
    if (this.session.isAuthenticated()) {
      const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
      await this.router.navigateByUrl(returnUrl ?? landingFor(this.session.user()), { replaceUrl: true });
    }
  }
}
