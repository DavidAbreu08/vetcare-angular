import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { SessionStore } from '../../../core/auth/session.store';
import { injectT } from '../../../core/i18n/i18n';
import { TutorFormat } from '../data/tutor-format';
import { injectAnimals, injectReservations } from '../data/tutor-resources';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { LoadState } from '../../../shared/load-state';
import { ReservationRow } from '../ui/reservation-row';

@Component({
  selector: 'vc-tutor-home',
  imports: [RouterLink, HlmButton, AnimalAvatar, LoadState, ReservationRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="mb-4 font-display text-title text-ink">{{ t('tutor.home.hello', { name: firstName() }) }}</h1>

    @if (reservations.data(); as list) {
      @if (list.upcoming[0]; as next) {
        <a [routerLink]="['/tutor/marcacoes', next.id]" class="grid gap-2 rounded-lg bg-brand-strong p-4 text-on-brand-strong">
          <span class="text-small">
            {{ t('tutor.home.next') }} · {{ format.longDate(next.startAt) }} · {{ format.time(next.startAt) }}
          </span>
          <span class="font-display text-heading">
            {{ next.animal?.name ?? t('tutor.reservation.unknownAnimal') }} · {{ next.service?.name ?? t('tutor.reservation.noService') }}
          </span>
          <span class="flex items-center justify-between gap-2 text-small">
            {{ next.employee?.name ?? t('tutor.reservation.toAssign') }}
            <span class="rounded-pill bg-white/20 px-2.5 py-0.5 font-bold">
              {{ t(next.status === 'CONFIRMED' ? 'reservationStatus.CONFIRMED' : 'reservationStatus.PENDING') }}
            </span>
          </span>
        </a>
      } @else if (animals.data()?.length) {
        <p class="text-ink-muted">{{ t('tutor.home.nothingBooked') }}</p>
      }
    } @else {
      <vc-load-state [error]="reservations.error()" (retry)="reservations.reload()" />
    }

    @if (animals.data(); as list) {
      @if (list.length) {
        <div class="mt-5 mb-2 flex items-center justify-between">
          <h2 class="font-display text-subheading">{{ t('tutor.home.animals') }}</h2>
          <a routerLink="/tutor/animais" class="flex min-h-tap-min items-center text-label font-bold text-brand-on-soft hover:underline">
            {{ t('tutor.home.seeAll') }}
          </a>
        </div>
        <ul class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          @for (animal of list; track animal.id) {
            <li>
              <a
                [routerLink]="['/tutor/animais', animal.id]"
                class="flex h-full items-center gap-3 rounded-lg border border-line bg-surface p-3 hover:border-brand"
              >
                <vc-animal-avatar [name]="animal.name" />
                <span class="min-w-0">
                  <span class="block truncate font-display font-extrabold">{{ animal.name }}</span>
                  <span class="block truncate text-small text-ink-muted">{{ format.summary(animal) }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
        <a hlmBtn size="block" routerLink="/tutor/marcar" class="mt-4">{{ t('tutor.book') }}</a>
      } @else {
        <section class="grid justify-items-center gap-3 px-3 py-9 text-center">
          <h2 class="font-display text-heading">{{ t('tutor.home.emptyTitle') }}</h2>
          <p class="max-w-[34ch] text-ink-muted">{{ t('tutor.home.emptyText') }}</p>
          <a hlmBtn routerLink="/tutor/animais/novo">{{ t('tutor.animal.add') }}</a>
        </section>
      }
    } @else {
      <vc-load-state class="mt-5 block" [error]="animals.error()" (retry)="animals.reload()" />
    }

    @if (others().length) {
      <h2 class="mt-6 mb-2 font-display text-subheading">{{ t('tutor.home.alsoBooked') }}</h2>
      <div class="rounded-lg border border-line bg-surface px-3.5">
        @for (reservation of others(); track reservation.id) {
          <vc-reservation-row [reservation]="reservation" />
        }
      </div>
    }
  `,
})
export class HomePage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly session = inject(SessionStore);
  protected readonly animals = injectAnimals();
  protected readonly reservations = injectReservations();
  protected readonly firstName = computed(() => this.session.user()?.name.trim().split(/\s+/)[0] ?? '');
  protected readonly others = computed(() => this.reservations.data()?.upcoming.slice(1, 4) ?? []);
}
