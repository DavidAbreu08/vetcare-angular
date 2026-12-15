import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleUser, lucideLogOut } from '@ng-icons/lucide';
import { SessionStore } from '../core/auth/session.store';
import { injectT } from '../core/i18n/i18n';

/** Who is signed in, the way to the account page and sign-out, for the header of the staff areas. */
@Component({
  selector: 'vc-account-actions',
  imports: [RouterLink, NgIcon],
  providers: [provideIcons({ lucideCircleUser, lucideLogOut })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-none items-center gap-2' },
  template: `
    <a
      routerLink="/conta"
      class="flex h-11 min-w-11 items-center justify-center gap-2 rounded-pill px-2 text-ink-muted hover:bg-surface-sunk hover:text-ink"
    >
      <ng-icon name="lucideCircleUser" size="24" aria-hidden="true" />
      <span class="sr-only">{{ t('areas.account') }}</span>
      <span class="hidden max-w-48 truncate text-label font-semibold sm:block">{{ session.user()?.name }}</span>
    </a>
    <button
      type="button"
      [attr.aria-label]="t('auth.logout')"
      [disabled]="signingOut()"
      (click)="logout()"
      class="flex size-11 flex-none items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunk hover:text-ink disabled:opacity-50"
    >
      <ng-icon name="lucideLogOut" size="22" aria-hidden="true" />
    </button>
  `,
})
export class AccountActions {
  protected readonly t = injectT();
  protected readonly session = inject(SessionStore);
  protected readonly signingOut = signal(false);

  protected async logout(): Promise<void> {
    this.signingOut.set(true);
    await this.session.logout().finally(() => this.signingOut.set(false));
  }
}
