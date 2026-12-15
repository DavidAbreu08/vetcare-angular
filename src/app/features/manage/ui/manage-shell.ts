import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { injectT } from '../../../core/i18n/i18n';
import { AccountActions } from '../../../shared/account-actions';
import { BrandMark } from '../../../shared/brand-mark';

@Component({
  selector: 'vc-manage-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AccountActions, BrandMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-bg">
      <header class="border-b border-line bg-surface">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 pt-2 sm:px-6">
          <a routerLink="/gestao" class="mr-auto flex min-h-tap-min min-w-0 items-center gap-2.5 text-ink">
            <vc-brand-mark />
            <span class="min-w-0 leading-tight">
              <span class="block font-display font-extrabold">{{ t('app.name') }}</span>
              <span class="block truncate text-small text-ink-muted">{{ t('areas.manage') }}</span>
            </span>
          </a>
          <vc-account-actions />
        </div>
        <nav [attr.aria-label]="t('manage.nav.label')" class="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pt-1 sm:px-5">
          @for (tab of tabs; track tab.path) {
            <a
              [routerLink]="tab.path"
              routerLinkActive
              [routerLinkActiveOptions]="{ exact: tab.path === '/gestao' }"
              ariaCurrentWhenActive="page"
              class="flex min-h-tap-min flex-none items-center border-b-2 border-transparent px-3 text-label font-semibold text-ink-muted -outline-offset-2 hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-brand-on-soft"
            >
              {{ t(tab.label) }}
            </a>
          }
        </nav>
      </header>
      <main class="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7"><router-outlet /></main>
    </div>
  `,
})
export class ManageShell {
  protected readonly t = injectT();
  protected readonly tabs = [
    { path: '/gestao', label: 'manage.nav.home' },
    { path: '/gestao/pedidos', label: 'manage.nav.requests' },
    { path: '/gestao/servicos', label: 'manage.nav.services' },
    { path: '/gestao/especies', label: 'manage.nav.species' },
    { path: '/gestao/equipa', label: 'manage.nav.team' },
  ] as const;
}
