import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../../core/auth/auth-api';
import { authPaths } from '../../../core/auth/auth-routing';
import { PasswordPolicyService, passwordPolicyValidator } from '../../../core/auth/password-policy';
import { SessionStore } from '../../../core/auth/session.store';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { createCooldown } from '../../../core/http/cooldown';
import { genericErrorMessage } from '../../../core/http/error-message';
import { waitText } from '../../../core/http/wait-text';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { AuthLayout } from '../ui/auth-layout';
import { matchValidator, revealErrors } from '../ui/form-utils';
import { PasswordChecklist } from '../ui/password-checklist';
import { PasswordToggle } from '../ui/password-input';
import { PasswordVisibility } from '../ui/password-visibility';

/** Format of the single-use token in the recovery and welcome emails. */
const RESET_TOKEN = /^[0-9a-f]{64}$/;

/**
 * Target of the backend's recovery and welcome emails: /auth/reset-password?token=<64 hex>.
 * The token is read once, kept only in memory and removed from the address bar and history at once,
 * so it does not linger in history, screenshots or the Referer header.
 */
@Component({
  selector: 'vc-reset-password-page',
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
    PasswordChecklist,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (linkInvalid()) {
      <vc-auth-layout [heading]="t('auth.reset.invalidLink')" [subtitle]="t('auth.reset.invalidLinkHint')">
        <a hlmBtn size="block" [routerLink]="paths.forgotPassword">{{ t('auth.reset.requestNew') }}</a>
        <p class="mt-6 text-center">
          <a class="font-bold text-brand-on-soft hover:underline" [routerLink]="paths.login">{{ t('common.backToLogin') }}</a>
        </p>
      </vc-auth-layout>
    } @else {
      <vc-auth-layout [heading]="t('auth.reset.title')" [subtitle]="t('auth.reset.subtitle')">
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid gap-5" [attr.aria-busy]="busy()">
          <div hlmField>
            <label hlmFieldLabel for="reset-password">{{ t('auth.reset.newPassword') }}</label>
            <div class="relative">
              <input
                hlmInput
                vcPasswordVisibility
                #pw="vcPasswordVisibility"
                id="reset-password"
                formControlName="password"
                autocomplete="new-password"
                aria-describedby="reset-password-rules"
                class="pr-11"
                required
              />
              <vc-password-toggle [for]="pw" />
            </div>
            <vc-password-checklist id="reset-password-rules" [value]="passwordValue()" [policy]="policy.policy()" />
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
            <hlm-field-error validator="passwordPolicy">{{ t('password.incomplete') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="reset-confirm">{{ t('password.confirm') }}</label>
            <div class="relative">
              <input
                hlmInput
                vcPasswordVisibility
                #pc="vcPasswordVisibility"
                id="reset-confirm"
                formControlName="confirm"
                autocomplete="new-password"
                class="pr-11"
                required
              />
              <vc-password-toggle [for]="pc" />
            </div>
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
            <hlm-field-error validator="mismatch">{{ t('password.mismatch') }}</hlm-field-error>
          </div>

          <p class="text-small text-ink-muted">{{ t('auth.reset.otherSessions') }}</p>

          @if (error(); as message) {
            <div hlmAlert variant="destructive" aria-live="assertive">
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }

          <button hlmBtn size="block" type="submit" [disabled]="busy() || cooldown.remaining() > 0">
            @if (busy()) {
              <hlm-spinner [aria-label]="t('auth.reset.submitting')" />
              {{ t('auth.reset.submitting') }}
            } @else {
              {{ t('auth.reset.submit') }}
            }
          </button>
        </form>
      </vc-auth-layout>
    }
  `,
})
export class ResetPasswordPage implements OnInit {
  protected readonly t = injectT();
  protected readonly paths = authPaths;
  protected readonly policy = inject(PasswordPolicyService);
  protected readonly cooldown = createCooldown();
  private readonly i18n = inject(I18n);
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly token = signal<string | null>(null);
  protected readonly linkInvalid = signal(false);
  protected readonly busy = signal(false);
  private readonly failure = signal<ApiError | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      password: ['', [Validators.required, passwordPolicyValidator(() => this.policy.policy())]],
      confirm: ['', [Validators.required]],
    },
    { validators: [matchValidator('password', 'confirm')] },
  );
  protected readonly passwordValue = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly error = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
    if (failure.isRateLimited && this.cooldown.remaining() > 0) {
      return this.t('errors.rateLimited', { wait: waitText(this.cooldown.remaining(), this.i18n) });
    }
    return genericErrorMessage(failure, this.i18n);
  });

  ngOnInit(): void {
    const raw = this.route.snapshot.queryParamMap.get('token');
    if (raw !== null) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
    if (raw && RESET_TOKEN.test(raw)) this.token.set(raw);
    else this.linkInvalid.set(true);
    void this.policy.load().then(() => this.form.controls.password.updateValueAndValidity());
  }

  protected async submit(): Promise<void> {
    const resetToken = this.token();
    if (!resetToken || this.busy() || this.cooldown.remaining() > 0) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const { password, confirm } = this.form.getRawValue();
    try {
      await firstValueFrom(this.api.resetPassword({ resetToken, newPassword: password, confirmNewPassword: confirm }));
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.busy.set(false);
      // The form already enforces the policy and the confirmation, so a 400 means the link itself is bad.
      if (apiError.status === 400) {
        this.token.set(null);
        this.linkInvalid.set(true);
        return;
      }
      this.failure.set(apiError);
      if (apiError.isRateLimited) this.cooldown.start(apiError.retryAfterSeconds ?? 60);
      return;
    }
    this.token.set(null);
    // Every session of that account was revoked; drop ours too (it may be a different account: harmless).
    if (this.session.isAuthenticated()) await this.session.logout({ navigate: false });
    this.busy.set(false);
    await this.router.navigate([authPaths.login], { queryParams: { reason: 'password-reset' }, replaceUrl: true });
  }
}
