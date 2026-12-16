import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HlmButton } from '@ui/button';
import { HlmSelectImports } from '@ui/select';
import { concat, last } from 'rxjs';
import { injectT } from '../../../core/i18n/i18n';
import { ClinicFormat } from '../../../shared/clinic-format';
import { clinicToday } from '../../../shared/clinic-time';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { injectAction } from '../data/action';
import { findCandidates } from '../data/candidates';
import { ManageApi } from '../data/manage-api';
import { PendingReservation } from '../data/manage.models';

/** A pending reservation that opens to choose who takes it, starting with who is free at that time. */
@Component({
  selector: 'vc-request-item',
  imports: [HlmButton, HlmSelectImports, LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let r = reservation();
    <details #box (toggle)="open.set(box.open)">
      <summary class="min-h-tap-min cursor-pointer px-4 py-3 -outline-offset-2 hover:bg-surface-sunk">
        <span class="font-display font-extrabold break-words">{{ animal() }} · {{ r.service?.name ?? t('clinic.noService') }}</span>
        <span class="block pl-4 text-small text-ink-muted">{{ format.longDate(r.startAt) }} · {{ format.time(r.startAt) }}</span>
        @if (r.employeeId) {
          <span class="block pl-4 text-small font-bold">
            {{ r.employee?.name ? t('manage.requests.assigned', { name: r.employee!.name! }) : t('manage.requests.assignedUnnamed') }}
          </span>
        }
      </summary>
      <div class="grid gap-4 border-t border-line bg-surface-sunk px-4 py-4">
        @if (r.reason) {
          <p class="break-words"><b>{{ t('manage.requests.reason') }}:</b> {{ r.reason }}</p>
        }
        @if (!r.service) {
          <p>{{ t('manage.requests.noService') }}</p>
        } @else if (candidates.data(); as people) {
          @if (people.free.length || people.others.length) {
            <div class="flex flex-wrap items-end gap-2">
              <div class="grid min-w-0 flex-1 basis-56 gap-1.5 sm:max-w-sm">
                <label [for]="'who-' + r.id" class="text-label font-semibold">{{ t('manage.requests.who') }}</label>
                <hlm-select [(value)]="chosen" [itemToString]="nameOf">
                  <hlm-select-trigger [buttonId]="'who-' + r.id">
                    <hlm-select-value [placeholder]="t('manage.requests.choose')" />
                  </hlm-select-trigger>
                  <hlm-select-content *hlmSelectPortal>
                    @for (group of groups(); track group.label) {
                      <hlm-select-group>
                        <hlm-select-label>{{ t(group.label) }}</hlm-select-label>
                        @for (person of group.people; track person.employeeId) {
                          <hlm-select-item [value]="person.employeeId">{{ person.name }}</hlm-select-item>
                        }
                      </hlm-select-group>
                    }
                  </hlm-select-content>
                </hlm-select>
              </div>
              <button hlmBtn type="button" [disabled]="action.busy() || !chosen()" (click)="confirm()">{{ t('manage.requests.confirm') }}</button>
            </div>
            @if (people.others.length) {
              <p class="text-small text-ink-muted">{{ t('manage.requests.othersHint') }}</p>
            }
          } @else {
            <p>{{ t('manage.requests.nobody') }}</p>
          }
        } @else {
          <vc-load-state [error]="candidates.error()" (retry)="candidates.reload()" />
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
  readonly reservation = input.required<PendingReservation>();
  /** Whatever happened, the list must be read again; a failure may have left the person assigned. */
  readonly settled = output<{ failure: string | null; animal: string }>();

  protected readonly open = signal(false);
  protected readonly animal = computed(() => this.reservation().animal?.name ?? this.t('clinic.unknownAnimal'));
  /** Compared by value: reading the list again must not undo a choice in another open request. */
  private readonly query = computed(
    () => {
      const { service, startAt } = this.reservation();
      return this.open() && service
        ? { serviceId: service.id, startAt, date: clinicToday(new Date(startAt)) }
        : undefined;
    },
    { equal: (a, b) => a?.serviceId === b?.serviceId && a?.startAt === b?.startAt },
  );
  protected readonly candidates = loaded(
    rxResource({ params: () => this.query(), stream: ({ params }) => findCandidates(this.api, params) }),
  );
  protected readonly groups = computed(() => {
    const people = this.candidates.data();
    if (!people) return [];
    return (
      [
        { label: 'manage.requests.free', people: people.free },
        { label: 'manage.requests.others', people: people.others },
      ] as const
    ).filter((group) => group.people.length);
  });
  /** Keeps a choice that is still possible. Otherwise: who is already assigned, or the only person free. */
  protected readonly chosen = linkedSignal<{ free: string[]; all: string[]; assigned: string | null }, string>({
    source: () => {
      const { free = [], others = [] } = this.candidates.data() ?? {};
      const ids = free.map((p) => p.employeeId);
      return { free: ids, all: [...ids, ...others.map((p) => p.employeeId)], assigned: this.reservation().employeeId };
    },
    computation: ({ free, all, assigned }, previous) => {
      if (previous && all.includes(previous.value)) return previous.value;
      if (assigned && all.includes(assigned)) return assigned;
      return free.length === 1 ? free[0]! : '';
    },
  });

  protected readonly nameOf = (id: string): string =>
    this.groups().flatMap((group) => group.people).find((person) => person.employeeId === id)?.name ?? '';

  protected async confirm(): Promise<void> {
    const { id, employeeId } = this.reservation();
    const confirm = this.api.confirm(id);
    const write =
      this.chosen() === employeeId ? confirm : concat(this.api.assign(id, this.chosen()), confirm).pipe(last());
    if (!(await this.action.run(write, this.t('manage.requests.conflict')))) this.candidates.reload();
    this.settled.emit({ failure: this.action.failure(), animal: this.animal() });
  }
}
