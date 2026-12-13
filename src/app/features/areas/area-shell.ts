import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmSpinner } from '@ui/spinner';
import { areaPaths } from '../../core/auth/auth-routing';
import { SessionStore } from '../../core/auth/session.store';
import { MessageKey, injectT } from '../../core/i18n/i18n';

/** Minimal authenticated frame until each area is rebuilt: area name, user, account and sign-out. */
@Component({
  selector: 'vc-area-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HlmButton, HlmSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-bg">
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-8">
        <a [routerLink]="home()" class="font-display text-heading text-brand-strong dark:text-brand">{{ t(titleKey()) }}</a>
        <nav class="flex flex-wrap items-center gap-2" [attr.aria-label]="t('areas.account')">
          @if (session.user(); as user) {
            <span class="text-small text-ink-muted">{{ user.name }}</span>
          }
          <a hlmBtn variant="ghost" size="sm" [routerLink]="paths.account" routerLinkActive="bg-brand-soft" ariaCurrentWhenActive="page">
            {{ t('areas.account') }}
          </a>
          <button hlmBtn variant="outline" size="sm" type="button" [disabled]="signingOut()" (click)="logout()">
            @if (signingOut()) {
              <hlm-spinner [aria-label]="t('auth.logout')" />
            }
            {{ t('auth.logout') }}
          </button>
        </nav>
      </header>
      <main class="mx-auto max-w-5xl px-4 py-8 sm:px-8"><router-outlet /></main>
    </div>
  `,
})
export class AreaShell {
  protected readonly t = injectT();
  protected readonly session = inject(SessionStore);
  protected readonly paths = areaPaths;
  readonly titleKey = input.required<MessageKey>();
  readonly home = input.required<string>();
  protected readonly signingOut = signal(false);

  protected async logout(): Promise<void> {
    this.signingOut.set(true);
    try {
      await this.session.logout();
    } finally {
      this.signingOut.set(false);
    }
  }
}
