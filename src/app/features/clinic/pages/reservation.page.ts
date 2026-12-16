import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HlmButton } from '@ui/button';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { BackLink } from '../../../shared/back-link';
import { ClinicFormat } from '../../../shared/clinic-format';
import { clinicToday } from '../../../shared/clinic-time';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { StatusPill } from '../../../shared/status-pill';
import { ClinicApi } from '../data/clinic-api';
import { canConfirm, lateMinutes } from '../data/day';
import { injectNow } from '../data/now';

@Component({
  selector: 'vc-clinic-reservation',
  imports: [HlmButton, HlmSpinner, BackLink, LoadState, StatusPill],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'data-density': 'touch' },
  template: `
    <vc-back-link to="/clinica" [queryParams]="backTo()" [label]="t('clinic.day.title')" />
    @if (reservation.data(); as r) {
      <div class="flex flex-wrap items-center gap-3">
        <vc-status-pill [status]="r.status" />
        @if (lateToday(); as minutes) {
          <span class="text-small font-bold text-ink-muted">{{ t('clinic.startedAgo', { minutes }) }}</span>
        }
      </div>
      <h1 class="mt-2 font-display text-title break-words">
        {{ r.animal?.name ?? t('clinic.unknownAnimal') }} · {{ r.service?.name ?? t('clinic.noService') }}
      </h1>
      <p class="mb-5 font-bold">{{ format.longDate(r.startAt) }} · {{ format.time(r.startAt) }}–{{ format.time(r.endAt) }}</p>

      @if (failure(); as message) {
        <p role="alert" class="mb-4 rounded-lg bg-danger-soft p-4">{{ message }}</p>
      }
      @if (pending()) {
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-pending-bg p-4">
          <p class="min-w-0 flex-1 basis-60">{{ t('clinic.reservation.pendingText') }}</p>
          @if (isAdmin()) {
            <button hlmBtn type="button" [disabled]="busy()" (click)="act('confirm')">
              @if (busy()) {
                <hlm-spinner [aria-label]="t('common.loading')" />
              }
              {{ t('clinic.reservation.confirm') }}
            </button>
          }
        </div>
      }

      <div class="grid items-start gap-4 sm:grid-cols-2">
        <section class="rounded-lg border border-line bg-surface p-4">
          <h2 class="mb-1 font-display text-subheading">{{ t('clinic.reservation.reason') }}</h2>
          <p class="break-words whitespace-pre-line">{{ r.reason || t('clinic.reservation.noReason') }}</p>
          @if (r.notes) {
            <h2 class="mt-4 mb-1 font-display text-subheading">{{ t('clinic.reservation.notes') }}</h2>
            <p class="break-words whitespace-pre-line">{{ r.notes }}</p>
          }
        </section>
        <section class="rounded-lg border border-line bg-surface p-4">
          <h2 class="mb-1 font-display text-subheading">{{ t('clinic.reservation.client') }}</h2>
          <p class="font-bold break-words">{{ r.client?.name ?? '—' }}</p>
          @if (r.client?.phone; as phone) {
            <a class="flex min-h-tap-min items-center text-brand-on-soft underline" [href]="'tel:' + phone">{{ phone }}</a>
          }
          @if (r.client?.email; as email) {
            <a class="flex min-h-tap-min items-center break-all text-brand-on-soft underline" [href]="'mailto:' + email">{{ email }}</a>
          }
        </section>
      </div>

      @if (late() && isAdmin()) {
        <button hlmBtn variant="outline" type="button" class="mt-6" [disabled]="busy()" (click)="dialog.showModal()">
          {{ t('clinic.reservation.noShow') }}
        </button>
      }
    } @else {
      <vc-load-state
        [error]="reservation.error()"
        [notFound]="t('clinic.reservation.notFound')"
        (retry)="reservation.reload()"
      />
    }

    <dialog
      #dialog
      aria-labelledby="no-show-title"
      class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-surface p-5 text-ink shadow-2 backdrop:bg-black/50"
    >
      <h2 id="no-show-title" class="font-display text-heading">{{ t('clinic.reservation.noShowTitle') }}</h2>
      <p class="mt-2 text-ink-muted">{{ t('clinic.reservation.noShowText') }}</p>
      <div class="mt-5 grid gap-2">
        <button hlmBtn variant="destructive" size="block" type="button" [disabled]="busy()" (click)="act('noShow')">
          @if (busy()) {
            <hlm-spinner [aria-label]="t('common.loading')" />
          }
          {{ t('clinic.reservation.noShow') }}
        </button>
        <button hlmBtn variant="outline" size="block" type="button" (click)="dialog.close()">{{ t('clinic.reservation.back') }}</button>
      </div>
    </dialog>
  `,
})
export class ClinicReservationPage {
  protected readonly t = injectT();
  protected readonly format = inject(ClinicFormat);
  private readonly i18n = inject(I18n);
  private readonly api = inject(ClinicApi);
  private readonly now = injectNow();
  private readonly session = inject(SessionStore);
  private readonly noShowDialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly reservation = loaded(
    rxResource({ params: () => this.id(), stream: ({ params }) => this.api.reservation(params) }),
  );
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);

  /** The API lets only administrators confirm and record no-shows; some of them also see patients. */
  protected readonly isAdmin = computed(() => !!this.session.user()?.roles.includes('ADMIN'));
  protected readonly pending = computed(() => {
    const r = this.reservation.data();
    return !!r && canConfirm(r, this.now());
  });
  protected readonly late = computed(() => {
    const r = this.reservation.data();
    return r ? lateMinutes(r, this.now()) : null;
  });
  private readonly isToday = computed(() => {
    const r = this.reservation.data();
    return !!r && clinicToday(new Date(r.startAt)) === clinicToday(this.now());
  });
  /** On later days the minutes mean nothing, but the no-show can still be recorded. */
  protected readonly lateToday = computed(() => (this.isToday() ? this.late() : null));
  /** Back to the day of this appointment, not always to today. */
  protected readonly backTo = computed(() => {
    const r = this.reservation.data();
    return r && !this.isToday() ? { dia: clinicToday(new Date(r.startAt)) } : {};
  });

  protected async act(action: 'confirm' | 'noShow'): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(this.api[action](this.id()));
    } catch (error: unknown) {
      const apiError = toApiError(error);
      this.failure.set(
        apiError.status === 409
          ? this.t(action === 'confirm' ? 'clinic.reservation.confirmConflict' : 'clinic.reservation.conflict')
          : genericErrorMessage(apiError, this.i18n),
      );
    } finally {
      this.busy.set(false);
      this.noShowDialog().nativeElement.close();
      // Success or conflict: the server knows the real state.
      this.reservation.reload();
    }
  }
}
