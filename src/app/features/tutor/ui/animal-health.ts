import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { HealthMetric, healthOf, isWeight, newestFirst } from '../data/health';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { MeasurementChart } from './measurement-chart';

/** What the clinic measured: the latest of each type, the weight over time and the full list. */
@Component({
  selector: 'vc-animal-health',
  imports: [LoadState, MeasurementChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (health(); as metrics) {
      @if (metrics.length) {
        <ul class="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2">
          @for (metric of metrics; track metric.type.id) {
            <li class="rounded-lg border border-line bg-surface p-3">
              <p class="text-small text-ink-muted">{{ metric.type.name }}</p>
              <p class="font-display text-[22px] leading-7 font-black">
                {{ format.quantity(metric.latest.value, metric.type.unit) }}
              </p>
              <p class="text-small text-ink-muted">{{ note(metric) }}</p>
            </li>
          }
        </ul>
        @if (weight(); as metric) {
          <h2 class="mt-6 mb-2 font-display text-subheading">{{ t('tutor.health.weightOverTime') }}</h2>
          <vc-measurement-chart [metric]="metric" />
        }
        <h2 class="mt-6 mb-2 font-display text-subheading">{{ t('tutor.health.all') }}</h2>
        <div class="rounded-lg border border-line bg-surface px-3.5">
          <table class="w-full">
            <thead class="sr-only">
              <tr>
                <th scope="col">{{ t('tutor.health.type') }}</th>
                <th scope="col">{{ t('tutor.health.value') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              @for (m of history(); track m.id) {
                <tr>
                  <th scope="row" class="py-2.5 pr-3 text-left font-normal">
                    <span class="block font-bold">{{ m.measurementType.name }}</span>
                    <span class="block text-small text-ink-muted">
                      {{ m.measuredAt ? format.shortDate(m.measuredAt) : t('tutor.health.noDate') }}
                    </span>
                  </th>
                  <td class="py-2.5 text-right font-bold tabular-nums">{{ format.quantity(m.value, m.measurementType.unit) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="mt-3 text-small text-ink-muted">{{ t('tutor.health.source') }}</p>
      } @else {
        <section class="grid justify-items-center gap-2 py-9 text-center">
          <h2 class="font-display text-heading">{{ t('tutor.health.emptyTitle') }}</h2>
          <p class="max-w-[36ch] text-ink-muted">{{ t('tutor.health.emptyText') }}</p>
        </section>
      }
    } @else {
      <vc-load-state [error]="measurements.error()" (retry)="measurements.reload()" />
    }
  `,
})
export class AnimalHealth {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly api = inject(TutorApi);
  readonly animalId = input.required<string>();

  protected readonly measurements = loaded(
    rxResource({ params: () => this.animalId(), stream: ({ params }) => this.api.measurements(params) }),
  );
  protected readonly health = computed(() => {
    const list = this.measurements.data();
    return list && healthOf(list);
  });
  /** A single point is not a trend. */
  protected readonly weight = computed(() => this.health()?.find((m) => isWeight(m) && m.series.length > 1));
  protected readonly history = computed(() => newestFirst(this.measurements.data() ?? []));

  protected note({ latest, previous, type }: HealthMetric): string {
    if (previous) {
      return this.t('tutor.health.since', {
        change: this.format.quantity(latest.value - previous.value, type.unit, true),
        date: this.format.shortDate(previous.measuredAt),
      });
    }
    return latest.measuredAt ? this.format.shortDate(latest.measuredAt) : this.t('tutor.health.noDate');
  }
}
