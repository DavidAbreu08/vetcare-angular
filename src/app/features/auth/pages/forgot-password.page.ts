import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../../core/auth/auth-api';
import { authPaths } from '../../../core/auth/auth-routing';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { createCooldown } from '../../../core/http/cooldown';
import { genericErrorMessage } from '../../../core/http/error-message';
import { waitText } from '../../../core/http/wait-text';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { AuthLayout } from '../ui/auth-layout';
import { emailValidator, normalizeEmail, revealErrors } from '../ui/form-utils';

/** Seconds before the same browser may ask for another link; the server also rate limits per IP. */
const RESEND_AFTER_SECONDS = 60;

@Component({
  selector: 'vc-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink, AuthLayout, HlmFieldImports, HlmInput, HlmButton, HlmSpinner, HlmAlertImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-auth-layout
      [heading]="sentTo() ? t('auth.forgot.sentTitle') : t('auth.forgot.title')"
      [subtitle]="sentTo() ? '' : t('auth.forgot.subtitle')"
    >
      @if (sentTo(); as email) {
        <div class="grid gap-4" role="status">
          <p class="text-body-lg text-ink">{{ t('auth.forgot.sent', { email }) }}</p>
          <p class="text-small text-ink-muted">{{ t('auth.forgot.sentHint') }}</p>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid gap-5" [class.mt-6]="sentTo()" [attr.aria-busy]="busy()">
        @if (!sentTo()) {
          <div hlmField>
            <label hlmFieldLabel for="forgot-email">{{ t('common.email') }}</label>
            <input
              hlmInput
              id="forgot-email"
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
        }

        @if (error(); as message) {
          <div hlmAlert variant="destructive" aria-live="assertive">
            <p hlmAlertDescription>{{ message }}</p>
          </div>
        }

        <button
          hlmBtn
          size="block"
          type="submit"
          [variant]="sentTo() ? 'outline' : 'default'"
          [disabled]="busy() || cooldown.remaining() > 0"
        >
          @if (busy()) {
            <hlm-spinner [aria-label]="t('auth.forgot.submitting')" />
            {{ t('auth.forgot.submitting') }}
          } @else {
            {{ t('auth.forgot.submit') }}
            @if (cooldown.remaining() > 0) {
              <span class="tabular-nums">({{ waitLabel() }})</span>
            }
          }
        </button>
      </form>

      <p class="mt-6 text-center">
        <a class="font-bold text-brand-on-soft hover:underline" [routerLink]="paths.login">{{ t('common.backToLogin') }}</a>
      </p>
    </vc-auth-layout>
  `,
})
export class ForgotPasswordPage {
  protected readonly t = injectT();
  protected readonly paths = authPaths;
  protected readonly cooldown = createCooldown();
  private readonly i18n = inject(I18n);
  private readonly api = inject(AuthApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, emailValidator]],
  });
  protected readonly busy = signal(false);
  protected readonly waitLabel = computed(() => waitText(this.cooldown.remaining(), this.i18n));
  protected readonly sentTo = signal<string | null>(null);
  private readonly failure = signal<ApiError | null>(null);
  protected readonly error = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
    if (failure.status === 400) return this.t('common.invalidEmail');
    if (failure.isRateLimited && this.cooldown.remaining() > 0) {
      return this.t('errors.rateLimited', { wait: waitText(this.cooldown.remaining(), this.i18n) });
    }
    return genericErrorMessage(failure, this.i18n);
  });

  protected async submit(): Promise<void> {
    if (this.busy() || this.cooldown.remaining() > 0) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const email = normalizeEmail(this.form.getRawValue().email);
    try {
      await firstValueFrom(this.api.forgotPassword(email));
      // The answer is the same whether or not the account exists, so the page says the same too.
      this.sentTo.set(email);
      this.cooldown.start(RESEND_AFTER_SECONDS);
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.failure.set(apiError);
      if (apiError.isRateLimited) this.cooldown.start(apiError.retryAfterSeconds ?? RESEND_AFTER_SECONDS);
    } finally {
      this.busy.set(false);
    }
  }
}
