import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { injectT } from '../../../core/i18n/i18n';
import { ReservationStatus } from '../data/tutor.models';

const COLORS: Record<ReservationStatus, string> = {
  PENDING: 'bg-status-pending-bg text-status-pending',
  CONFIRMED: 'bg-status-confirmed-bg text-status-confirmed',
  COMPLETED: 'bg-status-done-bg text-status-done',
  CANCELLED: 'bg-status-cancel-bg text-status-cancel',
  NO_SHOW: 'bg-status-noshow-bg text-status-noshow',
};

/** Colour, dot and text, always the three (design system). */
@Component({
  selector: 'vc-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[12.5px] leading-5 font-bold whitespace-nowrap {{ color() }}">
      <span class="size-[7px] rounded-full bg-current" aria-hidden="true"></span>{{ t(label()) }}
    </span>
  `,
})
export class StatusPill {
  protected readonly t = injectT();
  readonly status = input.required<ReservationStatus>();
  protected readonly color = computed(() => COLORS[this.status()]);
  protected readonly label = computed(() => `tutor.status.${this.status()}` as const);
}
