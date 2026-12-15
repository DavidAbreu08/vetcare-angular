import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectT } from '../../../core/i18n/i18n';
import { ClinicFormat } from '../../../shared/clinic-format';
import { StatusPill } from '../../../shared/status-pill';
import { ClinicReservation } from '../data/clinic.models';
import { lateMinutes } from '../data/day';

@Component({
  selector: 'vc-agenda-row',
  imports: [RouterLink, StatusPill],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let r = reservation();
    <a
      [routerLink]="['/clinica/marcacoes', r.id]"
      class="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-sunk {{ current() ? 'bg-brand-soft' : '' }}"
    >
      <span class="w-14 flex-none font-display text-[18px] font-black tabular-nums">{{ format.time(r.startAt) }}</span>
      <span class="min-w-0 flex-1 basis-40">
        <span class="block font-display font-extrabold break-words">
          {{ r.animal?.name ?? t('clinic.unknownAnimal') }} · {{ r.service?.name ?? t('clinic.noService') }}
        </span>
        <span class="block text-small break-words text-ink-muted">{{ details() }}</span>
      </span>
      @if (late(); as minutes) {
        <span class="text-small font-bold text-ink-muted">{{ t('clinic.startedAgo', { minutes }) }}</span>
      }
      <vc-status-pill [status]="r.status" />
    </a>
  `,
})
export class AgendaRow {
  protected readonly t = injectT();
  protected readonly format = inject(ClinicFormat);
  readonly reservation = input.required<ClinicReservation>();
  readonly now = input.required<Date>();
  /** The appointment happening now or the next one. */
  readonly current = input(false);
  /** Only worth showing on the day itself. */
  readonly showLate = input(false);
  protected readonly late = computed(() => (this.showLate() ? lateMinutes(this.reservation(), this.now()) : null));
  protected readonly details = computed(() =>
    [this.reservation().client?.name, this.reservation().reason].filter(Boolean).join(' · '),
  );
}
