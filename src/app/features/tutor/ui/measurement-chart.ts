import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { HealthMetric } from '../data/health';
import { TutorFormat } from '../data/tutor-format';

/**
 * One measurement over time. Time is to scale, so a gap between visits looks like a gap. The value axis does
 * not start at zero: the changes that matter are small. The table below the chart carries the same values.
 */
@Component({
  selector: 'vc-measurement-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-lg border border-line bg-surface p-3.5' },
  template: `
    @let current = points()[selected()];
    <p class="mb-2 flex flex-wrap items-baseline gap-x-2" aria-hidden="true">
      <span class="font-bold">{{ current.value }}</span>
      <span class="text-small text-ink-muted">{{ current.date }}</span>
    </p>
    <div class="flex gap-2">
      <div class="flex flex-col justify-between py-1 text-right text-[12px] leading-none text-ink-muted tabular-nums" aria-hidden="true">
        <span>{{ max() }}</span>
        <span>{{ min() }}</span>
      </div>
      <div
        class="relative h-32 min-w-0 flex-1 touch-pan-y"
        role="img"
        [attr.aria-label]="description()"
        (pointermove)="select($event)"
        (pointerdown)="select($event)"
        (pointerleave)="reset()"
      >
        <div class="absolute inset-x-0 top-2.5 bottom-2.5 border-y border-line" aria-hidden="true"></div>
        <div class="absolute inset-x-2 top-2.5 bottom-2.5">
          <svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline
              [attr.points]="line()"
              fill="none"
              class="stroke-brand"
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <span class="absolute inset-y-0 w-px bg-line-strong" [style.left.%]="current.x" aria-hidden="true"></span>
          @for (point of points(); track point.id; let i = $index) {
            <span
              aria-hidden="true"
              class="absolute -translate-1/2 rounded-full bg-brand ring-2 ring-surface {{ i === selected() ? 'size-3' : 'size-2' }}"
              [style.left.%]="point.x"
              [style.top.%]="point.y"
            ></span>
          }
        </div>
      </div>
    </div>
    <p class="mt-1 flex justify-between text-[12px] text-ink-muted" aria-hidden="true">
      <span>{{ points()[0].date }}</span>
      <span>{{ points().at(-1)!.date }}</span>
    </p>
  `,
})
export class MeasurementChart {
  private readonly format = inject(TutorFormat);
  /** Needs at least two dated measurements. */
  readonly metric = input.required<HealthMetric>();

  private readonly range = computed(() => {
    const values = this.metric().series.map((m) => m.value);
    const low = Math.min(...values);
    const high = Math.max(...values);
    // A flat line sits in the middle instead of dividing by zero.
    return low === high ? { low: low - 1, high: high + 1 } : { low, high };
  });
  protected readonly min = computed(() => this.quantity(this.range().low));
  protected readonly max = computed(() => this.quantity(this.range().high));

  protected readonly points = computed(() => {
    const { series } = this.metric();
    const { low, high } = this.range();
    const start = Date.parse(series[0].measuredAt);
    const length = Date.parse(series[series.length - 1].measuredAt) - start;
    return series.map((m, i) => ({
      id: m.id,
      x: 100 * (length ? (Date.parse(m.measuredAt) - start) / length : i / (series.length - 1)),
      y: (100 * (high - m.value)) / (high - low),
      value: this.quantity(m.value),
      date: this.format.shortDate(m.measuredAt),
    }));
  });
  protected readonly line = computed(() =>
    this.points()
      .map((p) => `${p.x},${p.y}`)
      .join(' '),
  );
  protected readonly description = computed(() => {
    const values = this.points().map((p) => `${p.date}, ${p.value}`);
    return `${this.metric().type.name}: ${values.join('; ')}`;
  });
  /** The latest one, unless the pointer is closer to another. */
  protected readonly selected = linkedSignal(() => this.points().length - 1);

  protected select(event: PointerEvent): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (100 * (event.clientX - box.left)) / box.width;
    const distances = this.points().map((p) => Math.abs(p.x - x));
    this.selected.set(distances.indexOf(Math.min(...distances)));
  }

  protected reset(): void {
    this.selected.set(this.points().length - 1);
  }

  private quantity(value: number): string {
    return this.format.quantity(value, this.metric().type.unit);
  }
}
