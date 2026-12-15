import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';
import { Employee, ManagedService } from '../data/manage.models';
import { ActionNotice } from './notices';

/** A person that opens to choose the services they provide. */
@Component({
  selector: 'vc-employee-item',
  imports: [HlmButton, LoadState, ActionNotice],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @let e = employee();
    <details #box (toggle)="box.open && opened.set(true)">
      <summary class="min-h-tap-min cursor-pointer px-4 py-3 -outline-offset-2 hover:bg-surface-sunk">
        <span class="font-display font-extrabold break-words">{{ e.name ?? e.email ?? '—' }}</span>
        <span class="ml-2 text-small text-ink-muted">
          {{ t(e.isAvailableForBookings ? 'manage.team.bookable' : 'manage.team.notBookable') }}
        </span>
      </summary>
      <div class="grid gap-4 border-t border-line bg-surface-sunk px-4 py-4">
        @if (e.email) {
          <p class="text-small break-all text-ink-muted">{{ e.email }}</p>
        }
        @if (!services().length) {
          <p>{{ t('manage.team.noServices') }}</p>
        } @else if (selected(); as chosen) {
          <fieldset [disabled]="action.busy()">
            <legend class="mb-1 text-label font-semibold">{{ t('manage.team.services') }}</legend>
            <div class="grid gap-x-6 sm:grid-cols-2">
              @for (service of offered(); track service.id) {
                <label class="flex min-h-tap-min cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    class="size-5 flex-none accent-brand"
                    [checked]="chosen.includes(service.id)"
                    (change)="toggle(service.id)"
                  />
                  <span class="min-w-0 break-words">
                    {{ service.name }}
                    @if (!service.isActive) {
                      <span class="text-small text-ink-muted">({{ t('manage.services.inactive') }})</span>
                    }
                  </span>
                </label>
              }
            </div>
          </fieldset>
          <p class="text-small text-ink-muted">{{ t('manage.team.hours') }}</p>
        } @else {
          <vc-load-state [error]="current.error()" (retry)="current.reload()" />
        }
        <vc-action-notice [failure]="action.failure()" [success]="saved() ? t('manage.team.saved') : null" />
        <div class="flex flex-wrap gap-2">
          @if (selected()) {
            <button hlmBtn type="button" [disabled]="action.busy() || !changed()" (click)="save()">{{ t('manage.save') }}</button>
          }
          <button hlmBtn variant="outline" type="button" [disabled]="action.busy()" (click)="toggleBookable()">
            {{ t(e.isAvailableForBookings ? 'manage.team.stop' : 'manage.team.resume') }}
          </button>
        </div>
      </div>
    </details>
  `,
})
export class EmployeeItem {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  protected readonly action = injectAction();
  readonly employee = input.required<Employee>();
  /** Every clinic service, inactive ones included. */
  readonly services = input.required<readonly ManagedService[]>();
  readonly updated = output<void>();

  /** Stays true after closing, so closing does not throw away a choice that was not saved. */
  protected readonly opened = signal(false);
  protected readonly saved = signal(false);
  protected readonly current = loaded(
    rxResource({
      // Only the id: a new copy of the same person must not read the services again and undo the choice.
      params: () => (this.opened() && this.services().length ? this.employee().id : undefined),
      stream: ({ params }) => this.api.qualifiedIds(params, new Set(this.services().map((s) => s.id))),
    }),
  );
  protected readonly selected = linkedSignal<string[] | null>(() => this.current.data());
  protected readonly changed = computed(() => {
    const before = this.current.data() ?? [];
    const after = this.selected() ?? [];
    return before.length !== after.length || after.some((id) => !before.includes(id));
  });
  /** New qualifications need an active service; inactive ones already held can be kept. */
  protected readonly offered = computed(() =>
    this.services().filter((s) => s.isActive || this.current.data()?.includes(s.id)),
  );

  protected toggle(id: string): void {
    this.saved.set(false);
    this.selected.update((ids) => ids && (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  protected async save(): Promise<void> {
    const ids = this.selected();
    if (!ids) return;
    this.saved.set(false);
    const write = this.api.setQualifiedIds(this.employee().id, ids);
    if (await this.action.run(write, this.t('manage.team.servicesConflict'))) {
      this.saved.set(true);
      this.current.reload();
    } else if (this.action.conflicted()) {
      // Saving replaces the whole list, so it must start from what the API has now.
      this.current.reload();
    }
  }

  protected async toggleBookable(): Promise<void> {
    this.saved.set(false);
    const { id, isAvailableForBookings } = this.employee();
    if (await this.action.run(this.api.setBookable(id, !isAvailableForBookings), this.t('errors.unexpected'))) this.updated.emit();
  }
}
