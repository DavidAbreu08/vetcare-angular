import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { concat, last } from 'rxjs';
import { injectT } from '../../../core/i18n/i18n';
import { ClinicFormat } from '../../../shared/clinic-format';
import { clinicToday } from '../../../shared/clinic-time';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { Reservation } from '../../../shared/reservation';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';

/** A pending reservation that opens to choose, among who is free at that time, who takes it. */
@Component({
  selector: 'vc-request-item',
  imports: [HlmButton, HlmInput, LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let r = reservation();
    <details #box (toggle)="open.set(box.open)">
      <summary class="min-h-tap-min cursor-pointer px-4 py-3 -outline-offset-2 hover:bg-surface-sunk">
        <span class="font-display font-extrabold break-words">{{ animal() }} · {{ r.service?.name ?? t('clinic.noService') }}</span>
        <span class="block pl-4 text-small text-ink-muted">{{ format.longDate(r.startAt) }} · {{ format.time(r.startAt) }}</span>
      </summary>
      <div class="grid gap-4 border-t border-line bg-surface-sunk px-4 py-4">
        @if (r.reason) {
          <p class="break-words"><b>{{ t('manage.requests.reason') }}:</b> {{ r.reason }}</p>
        }
        @if (!r.service) {
          <p>{{ t('manage.requests.noService') }}</p>
        } @else if (free(); as people) {
          @if (people.length) {
            <div class="flex flex-wrap items-end gap-2">
              <div class="grid min-w-0 flex-1 basis-56 gap-1.5 sm:max-w-sm">
                <label [for]="'who-' + r.id" class="text-label font-semibold">{{ t('manage.requests.who') }}</label>
                <select hlmInput #who [id]="'who-' + r.id" (change)="chosen.set(who.value)">
                  <option value="" [selected]="!chosen()">{{ t('manage.requests.choose') }}</option>
                  @for (person of people; track person.employeeId) {
                    <option [value]="person.employeeId" [selected]="person.employeeId === chosen()">{{ person.name }}</option>
                  }
                </select>
              </div>
              <button hlmBtn type="button" [disabled]="action.busy() || !chosen()" (click)="confirm()">{{ t('manage.requests.confirm') }}</button>
            </div>
          } @else {
            <p>{{ t('manage.requests.nobody') }}</p>
          }
        } @else {
          <vc-load-state [error]="availability.error()" (retry)="availability.reload()" />
        }
      </div>
    </details>
  `,
})
export class RequestItem {
  protected readonly t = injectT();
  protected readonly format = inject(ClinicFormat);
  private readonly api = inject(ManageApi);
  protected readonly action = injectAction();
  readonly reservation = input.required<Reservation>();
  /** Whatever happened, the list must be read again; a failure may have left the person assigned. */
  readonly settled = output<{ failure: string | null; animal: string }>();

  protected readonly open = signal(false);
  protected readonly animal = computed(() => this.reservation().animal?.name ?? this.t('clinic.unknownAnimal'));
  protected readonly availability = loaded(
    rxResource({
      params: () => {
        const { service, startAt } = this.reservation();
        return this.open() && service ? { serviceId: service.id, date: clinicToday(new Date(startAt)) } : undefined;
      },
      stream: ({ params }) => this.api.availability(params.date, params.serviceId),
    }),
  );
  /** Qualified people with a free slot starting exactly at the requested time. */
  protected readonly free = computed(() => {
    const start = Date.parse(this.reservation().startAt);
    return (
      this.availability.data()?.employees.filter((e) => e.slots.some((slot) => Date.parse(slot.startAt) === start)) ?? null
    );
  });
  /** With a single person free there is nothing to choose. */
  protected readonly chosen = linkedSignal(() => {
    const people = this.free();
    return people?.length === 1 ? people[0]!.employeeId : '';
  });

  protected async confirm(): Promise<void> {
    const { id } = this.reservation();
    const write = concat(this.api.assign(id, this.chosen()), this.api.confirm(id)).pipe(last());
    await this.action.run(write, this.t('manage.requests.conflict'));
    this.settled.emit({ failure: this.action.failure(), animal: this.animal() });
  }
}
