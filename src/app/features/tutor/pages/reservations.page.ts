import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { injectReservations } from '../data/tutor-resources';
import { LoadState } from '../../../shared/load-state';
import { ReservationRow } from '../ui/reservation-row';

@Component({
  selector: 'vc-tutor-reservations',
  imports: [RouterLink, HlmButton, LoadState, ReservationRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="mb-3 font-display text-title">{{ t('tutor.reservation.title') }}</h1>
    <div role="group" [attr.aria-label]="t('tutor.reservation.title')" class="mb-3 flex gap-1 rounded-md bg-surface-sunk p-1">
      @for (option of views; track option) {
        <button
          type="button"
          [attr.aria-pressed]="view() === option"
          (click)="view.set(option)"
          class="min-h-tap-min flex-1 rounded-sm text-label font-bold text-ink-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-1"
        >
          {{ t(option === 'upcoming' ? 'tutor.reservation.upcoming' : 'tutor.reservation.past') }}
        </button>
      }
    </div>
    @if (list(); as items) {
      @if (items.length) {
        <div class="rounded-lg border border-line bg-surface px-3.5">
          @for (reservation of items; track reservation.id) {
            <vc-reservation-row [reservation]="reservation" />
          }
        </div>
      } @else {
        <section class="grid justify-items-center gap-2 py-9 text-center">
          <h2 class="font-display text-heading">
            {{ t(view() === 'upcoming' ? 'tutor.reservation.emptyUpcoming' : 'tutor.reservation.emptyPast') }}
          </h2>
          <p class="max-w-[36ch] text-ink-muted">
            {{ t(view() === 'upcoming' ? 'tutor.reservation.emptyUpcomingText' : 'tutor.reservation.emptyPastText') }}
          </p>
        </section>
      }
    } @else {
      <vc-load-state [error]="reservations.error()" (retry)="reservations.reload()" />
    }
    <a hlmBtn size="block" class="mt-4" routerLink="/tutor/marcar">{{ t('tutor.book') }}</a>
  `,
})
export class ReservationsPage {
  protected readonly t = injectT();
  protected readonly views = ['upcoming', 'past'] as const;
  protected readonly view = signal<'upcoming' | 'past'>('upcoming');
  protected readonly reservations = injectReservations();
  protected readonly list = computed(() => this.reservations.data()?.[this.view()] ?? null);
}
