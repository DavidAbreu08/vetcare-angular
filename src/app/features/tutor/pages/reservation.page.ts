import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { isActive } from '../data/schedule';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { loaded } from '../../../shared/loaded';
import { BackLink } from '../../../shared/back-link';
import { LoadState } from '../../../shared/load-state';
import { StatusPill } from '../../../shared/status-pill';

@Component({
  selector: 'vc-tutor-reservation',
  imports: [RouterLink, HlmButton, HlmSpinner, BackLink, LoadState, StatusPill],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-back-link to="/tutor/marcacoes" [label]="t('tutor.reservation.title')" />
    @if (reservation.data(); as r) {
      @if (novo() && r.status === 'PENDING') {
        <div role="status" class="mb-4 rounded-lg bg-status-pending-bg p-4">
          <p class="font-display text-subheading text-status-pending">{{ t('tutor.reservation.sentTitle') }}</p>
          <p class="mt-1 text-ink">{{ t('tutor.reservation.sentText') }}</p>
        </div>
      }
      @if (anterior(); as old) {
        <p role="alert" class="mb-4 rounded-lg bg-danger-soft p-4">
          {{ t('tutor.reservation.oldNotCancelled') }}
          <a class="font-bold underline" [routerLink]="['/tutor/marcacoes', old]">{{ t('tutor.reservation.seeOld') }}</a>
        </p>
      }
      <vc-status-pill [status]="r.status" />
      <h1 class="mt-2 font-display text-title">
        {{ r.animal?.name ?? t('tutor.reservation.unknownAnimal') }} · {{ r.service?.name ?? t('tutor.reservation.noService') }}
      </h1>
      <p class="mb-4 font-bold">{{ format.longDate(r.startAt) }} · {{ format.time(r.startAt) }}</p>

      <dl class="divide-y divide-line rounded-lg border border-line bg-surface px-3.5">
        <div class="flex justify-between gap-3 py-2.5">
          <dt class="text-ink-muted">{{ t('tutor.reservation.professional') }}</dt>
          <dd class="text-right font-bold">{{ r.employee?.name ?? t('tutor.reservation.toAssign') }}</dd>
        </div>
        <div class="flex justify-between gap-3 py-2.5">
          <dt class="text-ink-muted">{{ t('tutor.reservation.duration') }}</dt>
          <dd class="text-right font-bold">{{ t('tutor.reservation.minutes', { count: minutes() }) }}</dd>
        </div>
        @if (r.reason) {
          <div class="flex justify-between gap-3 py-2.5">
            <dt class="flex-none text-ink-muted">{{ t('tutor.reservation.reason') }}</dt>
            <dd class="min-w-0 text-right font-bold break-words">{{ r.reason }}</dd>
          </div>
        }
      </dl>

      <h2 class="mt-6 mb-2 font-display text-subheading">{{ t('tutor.reservation.timeline') }}</h2>
      <ol class="ml-1.5 grid gap-3 border-l border-line pl-4">
        @for (event of timeline(); track event.label) {
          <li class="relative">
            <span
              aria-hidden="true"
              class="absolute top-1.5 -left-[22.5px] size-3 rounded-full {{ event.done ? 'bg-brand' : 'border-2 border-line-strong bg-surface' }}"
            ></span>
            <span class="block font-bold">{{ t(event.label) }}</span>
            @if (event.at) {
              <span class="block text-small text-ink-muted">{{ format.dateTime(event.at) }}</span>
            }
          </li>
        }
      </ol>

      @if (failure(); as message) {
        <p role="alert" class="mt-4 rounded-lg bg-danger-soft p-4">{{ message }}</p>
      }
      @if (active()) {
        <div class="mt-6 grid gap-2">
          @if (r.service) {
            <a hlmBtn variant="outline" size="block" routerLink="/tutor/marcar" [queryParams]="{ substitui: r.id }">
              {{ t('tutor.reservation.change') }}
            </a>
          }
          <button hlmBtn variant="ghost" size="block" type="button" (click)="confirm.showModal()">
            {{ t('tutor.reservation.cancel') }}
          </button>
        </div>
      }
    } @else {
      <vc-load-state
        [error]="reservation.error()"
        [notFound]="t('tutor.reservation.notFound')"
        (retry)="reservation.reload()"
      />
    }

    <dialog
      #confirm
      aria-labelledby="cancel-title"
      class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-surface p-5 text-ink shadow-2 backdrop:bg-black/50"
    >
      <h2 id="cancel-title" class="font-display text-heading">{{ t('tutor.reservation.cancelTitle') }}</h2>
      <p class="mt-2 text-ink-muted">{{ t('tutor.reservation.cancelText') }}</p>
      <div class="mt-5 grid gap-2">
        <button hlmBtn variant="destructive" size="block" type="button" [disabled]="busy()" (click)="cancel()">
          @if (busy()) {
            <hlm-spinner [aria-label]="t('tutor.reservation.cancelling')" />
          }
          {{ t('tutor.reservation.cancel') }}
        </button>
        <button hlmBtn variant="outline" size="block" type="button" (click)="confirm.close()">{{ t('tutor.reservation.keep') }}</button>
      </div>
    </dialog>
  `,
})
export class ReservationPage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('confirm');
  /** Route parameter. */
  readonly id = input.required<string>();
  /** Query parameter set right after sending the request. */
  readonly novo = input<string>();
  /** Query parameter: the reservation this one replaces, when it could not be cancelled. */
  readonly anterior = input<string>();

  protected readonly reservation = loaded(
    rxResource({ params: () => this.id(), stream: ({ params }) => this.api.reservation(params) }),
  );
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);
  protected readonly active = computed(() => {
    const r = this.reservation.data();
    return !!r && isActive(r);
  });
  protected readonly minutes = computed(() => {
    const r = this.reservation.data();
    return r ? Math.round((Date.parse(r.endAt) - Date.parse(r.startAt)) / 60_000) : 0;
  });

  /** The published timestamps say all a tutor needs, without another request for the history. */
  protected readonly timeline = computed(() => {
    const r = this.reservation.data();
    if (!r) return [];
    const open = isActive(r);
    return (
      [
        { label: 'tutor.reservation.requested', at: r.createdAt, done: true, show: true },
        { label: 'tutor.reservation.confirmed', at: r.confirmedAt, done: true, show: !!r.confirmedAt },
        { label: 'tutor.reservation.waiting', at: null, done: false, show: open && r.status === 'PENDING' },
        { label: 'tutor.reservation.cancelled', at: r.cancelledAt, done: true, show: r.status === 'CANCELLED' },
        {
          label: 'tutor.reservation.appointment',
          at: r.startAt,
          done: r.status === 'COMPLETED',
          show: r.status === 'COMPLETED' || (open && r.status === 'CONFIRMED'),
        },
      ] as const
    ).filter((event) => event.show);
  });

  protected async cancel(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(this.api.cancelReservation(this.id()));
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.failure.set(
        apiError.status === 409 ? this.t('tutor.reservation.cancelFailed') : genericErrorMessage(apiError, this.i18n),
      );
    } finally {
      this.busy.set(false);
      this.dialog().nativeElement.close();
      // Success or conflict: the server knows the real state.
      this.reservation.reload();
    }
  }
}
