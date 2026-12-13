import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SessionStore } from '../../core/auth/session.store';
import { injectT } from '../../core/i18n/i18n';

@Component({
  selector: 'vc-coming-soon-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="font-display text-title text-ink">{{ session.user()?.name }}</h1>
    <p class="mt-2 text-body-lg text-ink-muted">{{ t('areas.comingSoon') }}</p>
  `,
})
export class ComingSoonPage {
  protected readonly t = injectT();
  protected readonly session = inject(SessionStore);
}
