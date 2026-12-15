import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { injectT } from '../../../core/i18n/i18n';
import { AccountActions } from '../../../shared/account-actions';
import { BrandMark } from '../../../shared/brand-mark';
import { ClinicFormat } from '../../../shared/clinic-format';
import { injectNow } from '../data/now';

/** Frame of the clinic area: where you are, the clinic time and who is signed in. */
@Component({
  selector: 'vc-clinic-shell',
  imports: [RouterOutlet, RouterLink, AccountActions, BrandMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh bg-bg">
      <header class="border-b border-line bg-surface">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 sm:px-6">
          <a routerLink="/clinica" class="mr-auto flex min-h-tap-min min-w-0 items-center gap-2.5 text-ink">
            <vc-brand-mark />
            <span class="min-w-0 leading-tight">
              <span class="block font-display font-extrabold">{{ t('app.name') }}</span>
              <span class="block truncate text-small text-ink-muted">{{ t('areas.clinic') }}</span>
            </span>
          </a>
          <span class="font-display text-[22px] font-black tabular-nums">
            <span class="sr-only">{{ t('clinic.clock') }}</span> {{ clock() }}
          </span>
          <vc-account-actions class="ml-2" />
        </div>
      </header>
      <main class="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7"><router-outlet /></main>
    </div>
  `,
})
export class ClinicShell {
  protected readonly t = injectT();
  private readonly format = inject(ClinicFormat);
  private readonly now = injectNow();
  protected readonly clock = computed(() => this.format.time(this.now().toISOString()));
}
