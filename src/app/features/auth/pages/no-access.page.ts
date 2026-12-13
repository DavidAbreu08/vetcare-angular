import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HlmButton } from '@ui/button';
import { SessionStore } from '../../../core/auth/session.store';
import { injectT } from '../../../core/i18n/i18n';
import { AuthLayout } from '../ui/auth-layout';

/** A signed-in account without any role yet (for example a staff account still being set up). */
@Component({
  selector: 'vc-no-access-page',
  imports: [AuthLayout, HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-auth-layout [heading]="t('auth.noAccess.title')" [subtitle]="t('auth.noAccess.text')">
      <button hlmBtn size="block" variant="outline" type="button" [disabled]="busy()" (click)="logout()">
        {{ t('auth.logout') }}
      </button>
    </vc-auth-layout>
  `,
})
export class NoAccessPage {
  protected readonly t = injectT();
  private readonly session = inject(SessionStore);
  protected readonly busy = signal(false);

  protected async logout(): Promise<void> {
    this.busy.set(true);
    await this.session.logout().finally(() => this.busy.set(false));
  }
}
