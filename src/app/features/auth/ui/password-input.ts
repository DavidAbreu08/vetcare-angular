import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { injectT } from '../../../core/i18n/i18n';
import { PasswordVisibility } from './password-visibility';

/** Show/hide button placed after a password input inside a `relative` wrapper. */
@Component({
  selector: 'vc-password-toggle',
  imports: [NgIcon],
  providers: [provideIcons({ lucideEye, lucideEyeOff })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-ink-muted hover:text-ink"
      [attr.aria-label]="for().visible() ? t('common.hidePassword') : t('common.showPassword')"
      [attr.aria-pressed]="for().visible()"
      (click)="for().toggle()"
    >
      <ng-icon [name]="for().visible() ? 'lucideEyeOff' : 'lucideEye'" size="18" aria-hidden="true" />
    </button>
  `,
})
export class PasswordToggle {
  protected readonly t = injectT();
  readonly for = input.required<PasswordVisibility>();
}
