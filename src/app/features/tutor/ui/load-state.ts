import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { HlmButton } from '@ui/button';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';

/** What a screen shows while its data is not there: a skeleton, or the failure with a way out. */
@Component({
  selector: 'vc-load-state',
  imports: [HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message(); as text) {
      <div role="alert" class="grid justify-items-start gap-3 rounded-lg bg-danger-soft p-4 text-ink">
        <p>{{ text }}</p>
        @if (!missing()) {
          <button hlmBtn variant="outline" type="button" (click)="retry.emit()">{{ t('common.retry') }}</button>
        }
      </div>
    } @else {
      <div role="status" class="grid gap-3">
        <span class="sr-only">{{ t('common.loading') }}</span>
        @for (row of [1, 2, 3]; track row) {
          <div class="h-16 animate-pulse rounded-lg bg-line" aria-hidden="true"></div>
        }
      </div>
    }
  `,
})
export class LoadState {
  protected readonly t = injectT();
  private readonly i18n = inject(I18n);
  readonly error = input<unknown>();
  /** Shown for 400, 403 and 404: the item does not exist for this person, so retrying is pointless. */
  readonly notFound = input<string>();
  readonly retry = output<void>();

  private readonly failure = computed(() => (this.error() ? toApiError(this.error()) : null));
  protected readonly missing = computed(() => !!this.notFound() && [400, 403, 404].includes(this.failure()?.status ?? 0));
  protected readonly message = computed(() => {
    const failure = this.failure();
    if (!failure) return null;
    return this.missing() ? this.notFound()! : genericErrorMessage(failure, this.i18n);
  });
}
