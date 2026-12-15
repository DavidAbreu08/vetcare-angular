import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import { Observable, first, forkJoin, from, map, mergeMap, switchMap } from 'rxjs';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { ManageApi } from '../data/manage-api';

/** What still keeps tutors from booking, and the requests waiting for an answer. */
@Component({
  selector: 'vc-manage-home',
  imports: [RouterLink, NgIcon, LoadState],
  providers: [provideIcons({ lucideChevronRight })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="font-display text-title">{{ t('manage.home.title') }}</h1>
    <p class="mb-5 max-w-[60ch] text-ink-muted">{{ t('manage.home.intro') }}</p>
    @if (overview.data(); as o) {
      <ol class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        @for (step of steps(); track step.path) {
          <li>
            <a [routerLink]="step.path" class="flex items-center gap-4 px-4 py-4 -outline-offset-2 hover:bg-surface-sunk">
              <span class="min-w-0 flex-1">
                <span class="block font-display text-subheading">{{ t(step.title) }}</span>
                <span class="block text-small text-ink-muted">{{ t(step.text) }}</span>
              </span>
              @if (step.count) {
                <span class="font-display text-[22px] font-black tabular-nums">{{ step.count }}</span>
              } @else {
                <span class="rounded-pill bg-status-pending-bg px-2.5 py-0.5 text-small font-bold text-status-pending">
                  {{ t(step.missing) }}
                </span>
              }
              <ng-icon name="lucideChevronRight" size="20" class="flex-none text-ink-muted" aria-hidden="true" />
            </a>
          </li>
        }
      </ol>
      <a
        routerLink="/gestao/pedidos"
        class="mt-4 flex items-center gap-4 rounded-lg border border-line bg-surface px-4 py-4 hover:border-brand"
      >
        <span class="min-w-0 flex-1 font-display text-subheading">{{ t('manage.home.requests') }}</span>
        <span class="font-display text-[22px] font-black tabular-nums">{{ o.pending.length }}</span>
        <ng-icon name="lucideChevronRight" size="20" class="flex-none text-ink-muted" aria-hidden="true" />
      </a>
    } @else {
      <vc-load-state [error]="overview.error()" (retry)="overview.reload()" />
    }
  `,
})
export class ManageHomePage {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  protected readonly overview = loaded(
    rxResource({
      stream: () =>
        forkJoin({
          species: this.api.species(),
          services: this.api.services().pipe(
            switchMap((all) => {
              const active = all.filter((s) => s.isActive);
              return this.someoneQualified(active.map((s) => s.id)).pipe(map((staffed) => ({ active, staffed })));
            }),
          ),
          employees: this.api.employees(),
          pending: this.api.pendingReservations(new Date().toISOString()),
        }),
    }),
  );
  /** Only what tutors can use counts: active services, people who take appointments for at least one of them. */
  protected readonly steps = computed(() => {
    const o = this.overview.data();
    const bookable = o?.employees.filter((e) => e.isAvailableForBookings).length;
    const staffed = o?.services.staffed;
    return [
      {
        path: '/gestao/especies',
        title: 'manage.home.species',
        text: 'manage.home.speciesText',
        count: o?.species.length,
        missing: 'manage.home.missing',
      },
      {
        path: '/gestao/servicos',
        title: 'manage.home.services',
        text: 'manage.home.servicesText',
        count: o?.services.active.length,
        missing: 'manage.home.missing',
      },
      {
        path: '/gestao/equipa',
        title: 'manage.home.team',
        text: 'manage.home.teamText',
        count: staffed ? bookable : 0,
        missing: bookable ? 'manage.home.noQualified' : 'manage.home.missing',
      },
    ] as const;
  });

  /** Stops at the first service somebody provides. */
  private someoneQualified(serviceIds: string[]): Observable<boolean> {
    return from(serviceIds).pipe(
      mergeMap((id) => this.api.serviceEmployees(id), 4),
      map((people) => people.length > 0),
      first(Boolean, false),
    );
  }
}
