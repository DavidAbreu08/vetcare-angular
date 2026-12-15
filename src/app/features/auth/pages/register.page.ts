import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../../core/auth/auth-api';
import { authPaths, landingFor } from '../../../core/auth/auth-routing';
import { PasswordPolicyService, passwordPolicyValidator } from '../../../core/auth/password-policy';
import { SessionStore } from '../../../core/auth/session.store';
import { ApiError, toApiError } from '../../../core/http/api-error';
import { createCooldown } from '../../../core/http/cooldown';
import { genericErrorMessage } from '../../../core/http/error-message';
import { waitText } from '../../../core/http/wait-text';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { AuthLayout } from '../ui/auth-layout';
import { emailValidator, matchValidator, normalizeEmail, revealErrors } from '../ui/form-utils';
import { PasswordChecklist } from '../ui/password-checklist';
import { PasswordToggle } from '../ui/password-input';
import { PasswordVisibility } from '../ui/password-visibility';

@Component({
  selector: 'vc-register-page',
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
    <vc-auth-layout [heading]="t('auth.register.title')" [subtitle]="t('auth.register.subtitle')">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid gap-5" [attr.aria-busy]="busy()">
        <div hlmField>
          <label hlmFieldLabel for="reg-name">{{ t('common.name') }}</label>
          <input hlmInput id="reg-name" formControlName="name" autocomplete="name" maxlength="150" required />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="maxlength">{{ t('common.tooLong', { max: 150 }) }}</hlm-field-error>
        </div>

        <div hlmField>
          <label hlmFieldLabel for="reg-email">{{ t('common.email') }}</label>
          <input
            hlmInput
            id="reg-email"
            type="email"
            formControlName="email"
            autocomplete="email"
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
          <label hlmFieldLabel for="reg-password">{{ t('common.password') }}</label>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pw="vcPasswordVisibility"
              id="reg-password"
              formControlName="password"
              autocomplete="new-password"
              aria-describedby="reg-password-rules"
              class="pr-11"
              required
            />
            <vc-password-toggle [for]="pw" />
          </div>
          <vc-password-checklist id="reg-password-rules" [value]="passwordValue()" [policy]="policy.policy()" />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="passwordPolicy">{{ t('password.incomplete') }}</hlm-field-error>
        </div>

        <div hlmField>
          <label hlmFieldLabel for="reg-confirm">{{ t('password.confirm') }}</label>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pc="vcPasswordVisibility"
              id="reg-confirm"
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

        @if (error(); as message) {
          <div hlmAlert variant="destructive" aria-live="assertive">
            <p hlmAlertDescription>{{ message }}</p>
            @if (failure()?.status === 409) {
              <a class="mt-1 text-small font-bold underline" [routerLink]="paths.forgotPassword">{{ t('auth.login.forgot') }}</a>
            }
          </div>
        }

        <button hlmBtn size="block" type="submit" [disabled]="busy() || cooldown.remaining() > 0">
          @if (busy()) {
            <hlm-spinner [aria-label]="t('auth.register.submitting')" />
            {{ t('auth.register.submitting') }}
          } @else {
            {{ t('auth.register.submit') }}
          }
        </button>
      </form>

      <p class="mt-6 text-center text-body text-ink-muted">
        {{ t('auth.register.haveAccount') }}
        <a class="font-bold text-brand-on-soft hover:underline" [routerLink]="paths.login">{{ t('auth.register.login') }}</a>
      </p>
    </vc-auth-layout>
  `,
})
export class RegisterPage implements OnInit {
  protected readonly t = injectT();
  protected readonly paths = authPaths;
  protected readonly policy = inject(PasswordPolicyService);
  protected readonly cooldown = createCooldown();
  private readonly i18n = inject(I18n);
  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.maxLength(150)]],
      email: ['', [Validators.required, emailValidator]],
      password: ['', [Validators.required, passwordPolicyValidator(() => this.policy.policy())]],
      confirm: ['', [Validators.required]],
    },
    { validators: [matchValidator('password', 'confirm')] },
  );
  protected readonly passwordValue = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly busy = signal(false);
  protected readonly failure = signal<ApiError | null>(null);
  protected readonly error = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
    if (failure.status === 409) return this.t('auth.register.emailTaken');
    if (failure.isRateLimited && this.cooldown.remaining() > 0) {
      return this.t('errors.rateLimited', { wait: waitText(this.cooldown.remaining(), this.i18n) });
    }
    if (failure.status === 400 && failure.friendlyMessage) return failure.friendlyMessage;
    return genericErrorMessage(failure, this.i18n);
  });

  ngOnInit(): void {
    void this.policy.load().then(() => this.form.controls.password.updateValueAndValidity());
  }

  protected async submit(): Promise<void> {
    if (this.busy() || this.cooldown.remaining() > 0) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    const { name, password } = this.form.getRawValue();
    const email = normalizeEmail(this.form.getRawValue().email);
    try {
      await firstValueFrom(this.api.register({ name: name.trim(), email, password }));
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.failure.set(apiError);
      if (apiError.isRateLimited) this.cooldown.start(apiError.retryAfterSeconds ?? 30);
      this.busy.set(false);
      return;
    }
    // The account exists now. Sign in with the same credentials; if that fails, the sign-in page takes over.
    try {
      const user = await this.session.login({ email, password });
      await this.router.navigateByUrl(landingFor(user), { replaceUrl: true });
    } catch {
      await this.router.navigate([authPaths.login], { queryParams: { reason: 'registered' }, state: { email }, replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }
}
