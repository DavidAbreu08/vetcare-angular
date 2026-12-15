import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { filter, fromEvent, interval, merge } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { injectT } from '../../../core/i18n/i18n';
import { ClinicFormat } from '../../../shared/clinic-format';
import { clinicToday } from '../../../shared/clinic-time';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { ClinicApi } from '../data/clinic-api';
import { ClinicReservation } from '../data/clinic.models';
import { arrangeDay, dayOrToday, dayRange, shiftDay } from '../data/day';
import { injectNow } from '../data/now';
import { AgendaRow } from '../ui/agenda-row';

/** The API does not push changes, so an agenda left on screen is read again this often. */
const REFRESH_MS = 60_000;

interface Agenda {
  key: string | undefined;
  list: ClinicReservation[] | null;
}

@Component({
  selector: 'vc-clinic-day',
  imports: [RouterLink, NgIcon, HlmButton, LoadState, AgendaRow],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucideRefreshCw })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-title">{{ t('clinic.day.title') }}</h1>
        <p class="text-ink-muted" aria-live="polite">{{ format.longDate(format.noon(date())) }}</p>
      </div>
      <nav class="flex items-center gap-2" data-density="touch" [attr.aria-label]="t('clinic.day.choose')">
        <a hlmBtn variant="outline" routerLink="/clinica" [queryParams]="{ dia: previous() }" [attr.aria-label]="t('clinic.day.previous')">
          <ng-icon name="lucideChevronLeft" aria-hidden="true" />
        </a>
        <a hlmBtn variant="outline" routerLink="/clinica" [attr.aria-current]="isToday() ? 'date' : null">{{ t('clinic.day.today') }}</a>
        <a hlmBtn variant="outline" routerLink="/clinica" [queryParams]="{ dia: following() }" [attr.aria-label]="t('clinic.day.next')">
          <ng-icon name="lucideChevronRight" aria-hidden="true" />
        </a>
        <button hlmBtn variant="outline" type="button" [attr.aria-label]="t('clinic.day.refresh')" (click)="reload()">
          <ng-icon name="lucideRefreshCw" aria-hidden="true" />
        </button>
      </nav>
    </div>

    @if (day(); as d) {
      @if (failure()) {
        <p role="alert" class="mb-4 rounded-lg bg-danger-soft p-3">{{ t('clinic.day.stale') }}</p>
      }
      @if (d.agenda.length) {
        <ul class="mb-4 flex flex-wrap gap-2 text-small text-ink-muted">
          @for (stat of stats(); track stat.label) {
            <li class="rounded-pill border border-line bg-surface px-3 py-0.5">
              {{ t(stat.label) }} <b class="font-display text-[16px] font-black text-ink tabular-nums">{{ stat.value }}</b>
            </li>
          }
        </ul>
        <ul class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          @for (reservation of d.agenda; track reservation.id) {
            <li [attr.aria-current]="isToday() && reservation === d.next ? 'true' : null">
              <vc-agenda-row
                [reservation]="reservation"
                [now]="now()"
                [current]="isToday() && reservation === d.next"
                [showLate]="isToday()"
              />
            </li>
          }
        </ul>
      } @else {
        <section class="grid justify-items-center gap-2 rounded-lg border border-line bg-surface px-4 py-12 text-center">
          <h2 class="font-display text-heading">{{ t('clinic.day.emptyTitle') }}</h2>
          <p class="max-w-[42ch] text-ink-muted">{{ t('clinic.day.emptyText') }}</p>
        </section>
      }
      @if (d.off.length) {
        <h2 class="mt-6 mb-2 font-display text-subheading">{{ t('clinic.day.off') }}</h2>
        <ul class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          @for (reservation of d.off; track reservation.id) {
            <li><vc-agenda-row [reservation]="reservation" [now]="now()" /></li>
          }
        </ul>
      }
    } @else {
      <vc-load-state [error]="failure()" (retry)="reload()" />
    }
  `,
})
export class DayPage {
  protected readonly t = injectT();
  protected readonly format = inject(ClinicFormat);
  private readonly api = inject(ClinicApi);
  private readonly session = inject(SessionStore);
  protected readonly now = injectNow();
  /** Query parameter, YYYY-MM-DD. Without it the page follows the current day, also past midnight. */
  readonly dia = input<string>();

  protected readonly date = computed(() => dayOrToday(this.dia(), this.now()));
  protected readonly isToday = computed(() => this.date() === clinicToday(this.now()));
  protected readonly previous = computed(() => shiftDay(this.date(), -1));
  protected readonly following = computed(() => shiftDay(this.date(), 1));

  protected readonly employeeId = loaded(
    rxResource({ params: () => this.session.user()?.id, stream: () => this.api.myEmployeeId() }),
  );
  /** A string, so the clock ticking does not count as a new request. */
  private readonly request = computed(() => {
    const employeeId = this.employeeId.data();
    return employeeId ? `${employeeId} ${this.date()}` : undefined;
  });
  protected readonly reservations = loaded(
    rxResource({
      params: () => this.request(),
      stream: ({ params }) => {
        const [employeeId, date] = params.split(' ') as [string, string];
        return this.api.reservations(employeeId, dayRange(date));
      },
    }),
  );
  protected readonly failure = computed(() => this.employeeId.error() ?? this.reservations.error());
  /** The last agenda read for this person and day: a refresh that fails must not take it off the screen. */
  private readonly latest = linkedSignal<Agenda, Agenda>({
    source: () => ({ key: this.request(), list: this.reservations.data() }),
    computation: (current, previous) =>
      !current.list && previous && previous.value.key === current.key ? previous.value : current,
  });
  protected readonly day = computed(() => {
    const { list } = this.latest();
    return list && arrangeDay(list, this.now());
  });
  protected readonly stats = computed(() => {
    const count = this.day()?.count;
    return count
      ? ([
          { value: count.confirmed, label: 'clinic.day.confirmed' },
          { value: count.pending, label: 'clinic.day.pending' },
          { value: count.completed, label: 'clinic.day.completed' },
        ] as const)
      : [];
  });

  constructor() {
    // Read it again on a screen left open, and at once when the person comes back to it.
    const document = inject(DOCUMENT);
    merge(fromEvent(document, 'visibilitychange'), interval(REFRESH_MS))
      .pipe(
        filter(() => document.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.reload());
  }

  protected reload(): void {
    if (this.employeeId.data()) this.reservations.reload();
    else this.employeeId.reload();
  }
}
