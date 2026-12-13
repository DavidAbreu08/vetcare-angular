import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18n, LANGS, Lang, injectT } from '../../../core/i18n/i18n';

/** Frame of every public authentication page: brand, language switch, one centred card. */
@Component({
  selector: 'vc-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col bg-bg">
      <header class="flex items-center justify-between px-4 py-4 sm:px-8">
        <span class="flex items-center gap-2 font-display text-heading text-brand-strong dark:text-brand">
          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" class="text-brand-strong dark:text-brand">
            <rect width="24" height="24" rx="7" fill="currentColor" />
            <g fill="var(--on-brand-strong)">
              <circle cx="7.5" cy="9" r="1.7" /><circle cx="11" cy="6.6" r="1.7" /><circle cx="14.8" cy="7.2" r="1.7" />
              <path d="M8.2 16.2c0-2.6 1.9-4.6 4.1-4.6s3.9 2 3.9 4.3c0 1.5-1.2 2.3-2.5 2.3-.8 0-1.1-.4-1.6-.4s-.9.4-1.7.4c-1.2 0-2.2-.8-2.2-2z" />
            </g>
            <circle cx="18" cy="11" r="1.7" fill="var(--accent)" />
          </svg>
          {{ t('app.name') }}
        </span>
        <div role="group" [attr.aria-label]="t('app.language')" class="flex gap-1 text-small">
          @for (lang of langs; track lang) {
            <button
              type="button"
              class="rounded-sm px-2 py-1 font-semibold text-ink-muted hover:bg-surface-sunk aria-pressed:bg-brand-soft aria-pressed:text-brand-on-soft"
              [attr.aria-pressed]="i18n.lang() === lang"
              [attr.lang]="lang"
              (click)="setLang(lang)"
            >
              {{ lang.toUpperCase() }}<span class="sr-only"> · {{ lang === 'pt' ? t('app.languages.pt') : t('app.languages.en') }}</span>
            </button>
          }
        </div>
      </header>
      <main class="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center sm:pt-0">
        <div class="w-full max-w-[26rem] rounded-lg border border-line bg-surface p-6 shadow-1 sm:p-8">
          <h1 class="font-display text-title text-ink">{{ heading() }}</h1>
          @if (subtitle()) {
            <p class="mt-2 text-body text-ink-muted">{{ subtitle() }}</p>
          }
          <div class="mt-6"><ng-content /></div>
        </div>
      </main>
    </div>
  `,
})
export class AuthLayout {
  protected readonly i18n = inject(I18n);
  protected readonly t = injectT();
  protected readonly langs = LANGS;
  readonly heading = input.required<string>();
  readonly subtitle = input<string>('');

  protected setLang(lang: Lang): void {
    this.i18n.setLang(lang);
  }
}
