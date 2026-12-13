import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCircle } from '@ng-icons/lucide';
import { PasswordPolicy } from '../../../core/auth/auth.models';
import { PasswordRule, evaluatePassword } from '../../../core/auth/password-policy';
import { MessageKey, MessageParams, injectT } from '../../../core/i18n/i18n';

const LABELS: Record<PasswordRule, MessageKey> = {
  minLength: 'password.minLength',
  maxLength: 'password.maxLength',
  maxBytes: 'password.maxBytes',
  lowercase: 'password.lowercase',
  uppercase: 'password.uppercase',
  digit: 'password.digit',
  symbol: 'password.symbol',
};

/** Live list of the password rules; the input references it with aria-describedby. */
@Component({
  selector: 'vc-password-checklist',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck, lucideCircle })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-small text-ink-muted' },
  template: `
    <p>{{ t('password.rules') }}</p>
    <ul class="mt-1 grid gap-0.5">
      @for (item of results(); track item.rule) {
        <li class="flex items-center gap-2" [class.text-status-done]="item.met">
          <ng-icon [name]="item.met ? 'lucideCheck' : 'lucideCircle'" size="14" aria-hidden="true" />
          <span>{{ label(item.rule) }}</span>
          <span class="sr-only">({{ item.met ? t('password.met') : t('password.notMet') }})</span>
        </li>
      }
    </ul>
  `,
})
export class PasswordChecklist {
  protected readonly t = injectT();
  readonly value = input<string>('');
  readonly policy = input.required<PasswordPolicy>();
  protected readonly results = computed(() => evaluatePassword(this.value() ?? '', this.policy()));

  protected label(rule: PasswordRule): string {
    const params: MessageParams = { min: this.policy().minLength, max: this.policy().maxLength };
    return this.t(LABELS[rule], params);
  }
}
