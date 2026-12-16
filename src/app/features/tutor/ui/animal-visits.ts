import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';

/** Visits the clinic recorded. Voided ones do not count, so they are left out. */
@Component({
  selector: 'vc-animal-visits',
  imports: [LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (list(); as items) {
      @if (items.length) {
        <ul class="divide-y divide-line rounded-lg border border-line bg-surface px-3.5">
          @for (visit of items; track visit.id) {
            <li class="py-3">
              <p class="flex flex-wrap items-center justify-between gap-x-3">
                <span class="font-bold">{{ format.shortDate(visit.startedAt) }} · {{ format.time(visit.startedAt) }}</span>
                @if (visit.status === 'IN_PROGRESS') {
                  <span class="rounded-pill bg-status-progress-bg px-2.5 text-[12.5px] leading-6 font-bold text-status-progress">
                    {{ t('tutor.visits.inProgress') }}
                  </span>
                }
              </p>
              <p class="text-small text-ink-muted">{{ visit.employee.name }}</p>
              @if (visit.description) {
                <p class="mt-1 break-words whitespace-pre-line">{{ visit.description }}</p>
              }
            </li>
          }
        </ul>
        <p class="mt-3 text-small text-ink-muted">{{ t('tutor.visits.notes') }}</p>
      } @else {
        <section class="grid justify-items-center gap-2 py-9 text-center">
          <h2 class="font-display text-heading">{{ t('tutor.visits.emptyTitle') }}</h2>
          <p class="max-w-[36ch] text-ink-muted">{{ t('tutor.visits.emptyText') }}</p>
        </section>
      }
    } @else {
      <vc-load-state [error]="visits.error()" (retry)="visits.reload()" />
    }
  `,
})
export class AnimalVisits {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly api = inject(TutorApi);
  readonly animalId = input.required<string>();

  protected readonly visits = loaded(
    rxResource({ params: () => this.animalId(), stream: ({ params }) => this.api.visits(params) }),
  );
  protected readonly list = computed(() => this.visits.data()?.filter((v) => v.status !== 'VOIDED') ?? null);
}
