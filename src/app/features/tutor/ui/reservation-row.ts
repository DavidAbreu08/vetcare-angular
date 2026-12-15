import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectT } from '../../../core/i18n/i18n';
import { TutorFormat } from '../data/tutor-format';
import { Reservation } from '../../../shared/reservation';
import { StatusPill } from '../../../shared/status-pill';

@Component({
  selector: 'vc-reservation-row',
  imports: [RouterLink, StatusPill],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block border-b border-line last:border-b-0' },
  template: `
    @let r = reservation();
    <a [routerLink]="['/tutor/marcacoes', r.id]" class="flex items-center gap-3 py-3 hover:text-brand-on-soft">
      <span class="w-14 flex-none rounded-sm bg-surface-sunk py-1 text-center leading-tight">
        <span class="block text-[11.5px] text-ink-muted">{{ format.weekday(r.startAt) }}</span>
        <span class="block font-display text-[18px] font-black text-ink">{{ format.dayNumber(r.startAt) }}</span>
        <span class="block text-[11.5px] text-ink-muted">{{ format.month(r.startAt) }}</span>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-bold">
          {{ r.animal?.name ?? t('tutor.reservation.unknownAnimal') }} · {{ r.service?.name ?? t('tutor.reservation.noService') }}
        </span>
        <span class="block text-small text-ink-muted">
          {{ format.time(r.startAt) }} · {{ r.employee?.name ?? t('tutor.reservation.toAssign') }}
        </span>
      </span>
      <vc-status-pill [status]="r.status" />
    </a>
  `,
})
export class ReservationRow {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  readonly reservation = input.required<Reservation>();
}
