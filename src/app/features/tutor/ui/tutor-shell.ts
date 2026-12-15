import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendarDays, lucideCircleUser, lucideHouse, lucideLogOut, lucidePawPrint } from '@ng-icons/lucide';
import { SessionStore } from '../../../core/auth/session.store';
import { injectT } from '../../../core/i18n/i18n';
import { BrandMark } from '../../../shared/brand-mark';

/** Frame of the portal: tabs at the bottom on phones, in the header from `sm` up. */
@Component({
  selector: 'vc-tutor-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgIcon, BrandMark],
  providers: [provideIcons({ lucideCalendarDays, lucideCircleUser, lucideHouse, lucideLogOut, lucidePawPrint })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-bg pb-24 sm:pb-0" data-density="touch">
      <header class="border-line sm:border-b sm:bg-surface">
        <div class="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
          <a routerLink="/tutor" class="flex min-h-tap-min items-center gap-2 font-display text-subheading text-ink">
            <vc-brand-mark />{{ t('app.name') }}
          </a>
          <nav
            [attr.aria-label]="t('tutor.nav.label')"
            class="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-surface px-1 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:ml-4 sm:flex sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0"
          >
            @for (tab of tabs; track tab.path) {
              <a
                [routerLink]="tab.path"
                routerLinkActive
                [routerLinkActiveOptions]="{ exact: tab.exact }"
                ariaCurrentWhenActive="page"
                class="group flex min-h-tap-min flex-col items-center justify-center gap-0.5 rounded-sm text-[12px] font-semibold text-ink-muted hover:text-ink aria-[current=page]:text-brand-on-soft sm:flex-row sm:px-3 sm:text-label sm:aria-[current=page]:bg-brand-soft"
              >
                <span class="flex rounded-pill px-3 py-0.5 group-aria-[current=page]:bg-brand-soft sm:hidden">
                  <ng-icon [name]="tab.icon" size="22" aria-hidden="true" />
                </span>
                {{ t(tab.label) }}
              </a>
            }
          </nav>
          <a
            routerLink="/conta"
            [attr.aria-label]="t('areas.account')"
            class="ml-auto flex size-11 items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunk hover:text-ink"
          >
            <ng-icon name="lucideCircleUser" size="24" aria-hidden="true" />
          </a>
          <button
            type="button"
            [attr.aria-label]="t('auth.logout')"
            [disabled]="signingOut()"
            (click)="logout()"
            class="flex size-11 items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunk hover:text-ink disabled:opacity-50"
          >
            <ng-icon name="lucideLogOut" size="22" aria-hidden="true" />
          </button>
        </div>
      </header>
      <main class="mx-auto max-w-3xl px-4 pt-2 pb-8 sm:pt-8"><router-outlet /></main>
    </div>
  `,
})
export class TutorShell {
  protected readonly t = injectT();
  private readonly session = inject(SessionStore);
  protected readonly signingOut = signal(false);
  protected readonly tabs = [
    { path: '/tutor', exact: true, icon: 'lucideHouse', label: 'tutor.nav.home' },
    { path: '/tutor/animais', exact: false, icon: 'lucidePawPrint', label: 'tutor.nav.animals' },
    { path: '/tutor/marcacoes', exact: false, icon: 'lucideCalendarDays', label: 'tutor.nav.reservations' },
  ] as const;

  protected async logout(): Promise<void> {
    this.signingOut.set(true);
    await this.session.logout().finally(() => this.signingOut.set(false));
  }
}
