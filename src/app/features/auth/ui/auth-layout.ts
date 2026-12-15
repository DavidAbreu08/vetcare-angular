import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18n, LANGS, Lang, injectT } from '../../../core/i18n/i18n';
import { BrandMark } from '../../../shared/brand-mark';

/** Frame of every public authentication page: brand, language switch, one centred card. */
@Component({
  selector: 'vc-auth-layout',
  imports: [BrandMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col bg-bg">
      <header class="flex items-center justify-between px-4 py-4 sm:px-8">
        <span class="flex items-center gap-2 font-display text-heading text-brand-strong dark:text-brand">
          <vc-brand-mark />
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
