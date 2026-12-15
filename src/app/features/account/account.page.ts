import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { PasswordPolicyService, passwordPolicyValidator } from '../../core/auth/password-policy';
import { SessionStore } from '../../core/auth/session.store';
import { ApiError, toApiError } from '../../core/http/api-error';
import { createCooldown } from '../../core/http/cooldown';
import { genericErrorMessage } from '../../core/http/error-message';
import { waitText } from '../../core/http/wait-text';
import { I18n, injectT } from '../../core/i18n/i18n';
import { differentFromValidator, matchValidator, revealErrors } from '../auth/ui/form-utils';
import { PasswordChecklist } from '../auth/ui/password-checklist';
import { PasswordToggle } from '../auth/ui/password-input';
import { PasswordVisibility } from '../auth/ui/password-visibility';

@Component({
  selector: 'vc-account-page',
  imports: [
    ReactiveFormsModule,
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
    <h1 class="font-display text-title text-ink">{{ t('areas.account') }}</h1>
    @if (session.user(); as user) {
      <p class="mt-1 text-body text-ink-muted">{{ user.name }} · {{ user.email }}</p>
    }

    <section class="mt-8 max-w-md rounded-lg border border-line bg-surface p-6 shadow-1" aria-labelledby="change-title">
      <h2 id="change-title" class="font-display text-heading text-ink">{{ t('auth.change.title') }}</h2>
      <p class="mt-1 text-small text-ink-muted">{{ t('auth.change.subtitle') }}</p>

      @if (done()) {
        <div hlmAlert class="mt-4 border-transparent bg-status-done-bg text-status-done" role="status">
          <p hlmAlertDescription class="text-current">{{ t('auth.change.done') }}</p>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="mt-5 grid gap-5" [attr.aria-busy]="busy()">
        <!-- Lets password managers associate the change with the right account. -->
        <input type="text" class="sr-only" tabindex="-1" aria-hidden="true" autocomplete="username" [value]="session.user()?.email ?? ''" readonly />

        <div hlmField>
          <label hlmFieldLabel for="change-current">{{ t('auth.change.current') }}</label>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pcur="vcPasswordVisibility"
              id="change-current"
              formControlName="current"
              autocomplete="current-password"
              maxlength="1024"
              class="pr-11"
              required
            />
            <vc-password-toggle [for]="pcur" />
          </div>
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="wrongCurrent">{{ t('auth.change.wrongCurrent') }}</hlm-field-error>
        </div>

        <div hlmField>
          <label hlmFieldLabel for="change-new">{{ t('auth.change.newPassword') }}</label>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pnew="vcPasswordVisibility"
              id="change-new"
              formControlName="password"
              autocomplete="new-password"
              aria-describedby="change-password-rules"
              class="pr-11"
              required
            />
            <vc-password-toggle [for]="pnew" />
          </div>
          <vc-password-checklist id="change-password-rules" [value]="passwordValue()" [policy]="policy.policy()" />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="passwordPolicy">{{ t('password.incomplete') }}</hlm-field-error>
          <hlm-field-error validator="sameAsOld">{{ t('password.sameAsOld') }}</hlm-field-error>
        </div>

        <div hlmField>
          <label hlmFieldLabel for="change-confirm">{{ t('password.confirm') }}</label>
          <div class="relative">
            <input
              hlmInput
              vcPasswordVisibility
              #pconf="vcPasswordVisibility"
              id="change-confirm"
              formControlName="confirm"
              autocomplete="new-password"
              class="pr-11"
              required
            />
            <vc-password-toggle [for]="pconf" />
          </div>
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="mismatch">{{ t('password.mismatch') }}</hlm-field-error>
        </div>

        @if (error(); as message) {
          <div hlmAlert variant="destructive" aria-live="assertive">
            <p hlmAlertDescription>{{ message }}</p>
          </div>
        }

        <button hlmBtn type="submit" class="justify-self-start" [disabled]="busy() || cooldown.remaining() > 0">
          @if (busy()) {
            <hlm-spinner [aria-label]="t('auth.change.submitting')" />
            {{ t('auth.change.submitting') }}
          } @else {
            {{ t('auth.change.submit') }}
          }
        </button>
      </form>
    </section>

    <section class="mt-6 max-w-md">
      <button hlmBtn variant="destructive" type="button" [disabled]="signingOut()" (click)="logoutEverywhere()">
        {{ t('auth.logoutEverywhere') }}
      </button>
    </section>
  `,
})
export class AccountPage implements OnInit {
  protected readonly t = injectT();
  protected readonly session = inject(SessionStore);
  protected readonly policy = inject(PasswordPolicyService);
  protected readonly cooldown = createCooldown();
  private readonly i18n = inject(I18n);
  private readonly api = inject(AuthApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      current: ['', [Validators.required]],
      password: ['', [Validators.required, passwordPolicyValidator(() => this.policy.policy())]],
      confirm: ['', [Validators.required]],
    },
    { validators: [differentFromValidator('current', 'password'), matchValidator('password', 'confirm')] },
  );
  protected readonly passwordValue = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly signingOut = signal(false);
  private readonly failure = signal<ApiError | null>(null);
  protected readonly error = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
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
    this.done.set(false);
    const { current, password, confirm } = this.form.getRawValue();
    try {
      const session = await firstValueFrom(
        this.api.changePassword({ oldPassword: current, newPassword: password, confirmNewPassword: confirm }),
      );
      this.session.adoptSession(session);
      this.form.reset();
      this.done.set(true);
    } catch (error: unknown) {
      const apiError = toApiError(error);
      if (apiError.status === 400 && apiError.errorMetadata === 'INVALID_VALUE') {
        // The form already checks policy, confirmation and "different from current": what is left is a wrong current password.
        this.form.controls.current.setErrors({ wrongCurrent: true });
        this.form.controls.current.markAsTouched();
        revealErrors(this.form, this.host);
      } else {
        this.failure.set(apiError);
        if (apiError.isRateLimited) this.cooldown.start(apiError.retryAfterSeconds ?? 30);
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async logoutEverywhere(): Promise<void> {
    this.signingOut.set(true);
    await this.session.logout({ everywhere: true }).finally(() => this.signingOut.set(false));
  }
}
