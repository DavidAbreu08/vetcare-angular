import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { clinicToday } from '../../../shared/clinic-time';
import { bookingDays, isActive, mergeSlots } from '../data/schedule';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { loaded } from '../../../shared/loaded';
import { injectAnimals } from '../data/tutor-resources';
import { Slot } from '../../../shared/reservation';
import { ServiceItem } from '../data/tutor.models';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { LoadState } from '../../../shared/load-state';

type Step = 'animal' | 'service' | 'slot' | 'review';
const DAYS_SHOWN = 14;

/**
 * Booking wizard: animal → service → day and time → review. The animal step is skipped when there is
 * nothing to choose. A tutor cannot choose the professional: the API accepts employeeId only from administrators.
 * With `substitui` it changes the time of a reservation: only administrators may reschedule, so the portal sends
 * a new request and then cancels the old one.
 * TODO(multi-org): add the unit step when the API has units.
 */
@Component({
  selector: 'vc-tutor-booking',
  imports: [RouterLink, NgIcon, HlmButton, HlmInput, HlmSpinner, AnimalAvatar, LoadState],
  providers: [provideIcons({ lucideChevronLeft, lucideX })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="mx-auto min-h-dvh max-w-xl bg-bg px-4 pt-2 pb-8" data-density="touch">
      <div class="flex items-center gap-2">
        <button type="button" [class]="iconButton" [attr.aria-label]="t('tutor.back')" (click)="back()">
          <ng-icon name="lucideChevronLeft" size="22" aria-hidden="true" />
        </button>
        <h1 class="flex-1 font-display text-heading">{{ t(substitui() ? 'tutor.booking.changeTitle' : 'tutor.booking.title') }}</h1>
        <a [routerLink]="exit()" [class]="iconButton" [attr.aria-label]="t('tutor.booking.close')">
          <ng-icon name="lucideX" size="22" aria-hidden="true" />
        </a>
      </div>

      @if (substitui() && !replaced.data()) {
        <vc-load-state
          class="mt-4 block"
          [error]="replaced.error()"
          [notFound]="t('tutor.reservation.notFound')"
          (retry)="replaced.reload()"
        />
      } @else if (replaced.data() && animals.data() && !canReplace()) {
        <p role="alert" class="mt-4 rounded-lg bg-accent-soft p-4 text-on-accent-soft">{{ t('tutor.booking.cannotChange') }}</p>
      } @else if (animals.data(); as list) {
        @if (list.length) {
          <p class="sr-only">{{ t('tutor.booking.step', { current: index() + 1, total: steps().length }) }}</p>
          <div class="my-3 flex gap-1" aria-hidden="true">
            @for (name of steps(); track name; let i = $index) {
              <span class="h-1 flex-1 rounded-pill {{ i <= index() ? 'bg-brand' : 'bg-line' }}"></span>
            }
          </div>

          @switch (step()) {
            @case ('animal') {
              <h2 #heading tabindex="-1" [class]="headingClass">{{ t('tutor.booking.animal') }}</h2>
              @for (animal of list; track animal.id) {
                <button type="button" [class]="choice" (click)="pickAnimal(animal.id)">
                  <vc-animal-avatar [name]="animal.name" />
                  <span>
                    <span class="block font-bold">{{ animal.name }}</span>
                    <span class="block text-small text-ink-muted">{{ format.summary(animal) }}</span>
                  </span>
                </button>
              }
            }
            @case ('service') {
              <h2 #heading tabindex="-1" [class]="headingClass">{{ t('tutor.booking.service') }}</h2>
              @if (services.data(); as options) {
                @for (option of options; track option.id) {
                  <button type="button" [class]="choice" (click)="pickService(option)">
                    <span class="min-w-0 flex-1">
                      <span class="block font-bold">{{ option.name }}</span>
                      <span class="block text-small text-ink-muted">{{ option.description }}</span>
                    </span>
                    @if (option.durationMinutes; as count) {
                      <span class="text-label whitespace-nowrap text-ink-muted">
                        {{ t('tutor.reservation.minutes', { count }) }}
                      </span>
                    }
                  </button>
                } @empty {
                  <p class="rounded-lg bg-accent-soft p-4 text-on-accent-soft">{{ t('tutor.booking.noServices') }}</p>
                }
              } @else {
                <vc-load-state [error]="services.error()" (retry)="services.reload()" />
              }
            }
            @case ('slot') {
              <h2 #heading tabindex="-1" [class]="headingClass">{{ t('tutor.booking.slot') }}</h2>
              @if (replaced.data(); as old) {
                <p class="mb-3 rounded-lg bg-surface-sunk p-4">
                  {{ t('tutor.booking.changing', { date: format.longDate(old.startAt), time: format.time(old.startAt) }) }}
                </p>
              }
              @if (slotTaken()) {
                <p role="alert" class="mb-3 rounded-lg bg-danger-soft p-4">{{ t('tutor.booking.slotTaken') }}</p>
              }
              @if (days(); as options) {
                <div role="group" [attr.aria-label]="t('tutor.booking.days')" class="flex gap-2 overflow-x-auto p-0.5 pb-2">
                  @for (option of options; track option.date) {
                    @let noon = format.noon(option.date);
                    <button
                      type="button"
                      [disabled]="!option.open"
                      [attr.aria-pressed]="option.date === day()"
                      [attr.aria-label]="format.longDate(noon) + (option.open ? '' : ', ' + t('tutor.booking.closed'))"
                      (click)="pickDay(option.date)"
                      class="grid min-h-[68px] w-[58px] flex-none place-content-center rounded-md border border-line-strong bg-surface text-center leading-tight hover:border-brand disabled:border-line disabled:bg-surface-sunk disabled:text-ink-faint aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
                    >
                      <span class="text-[12px]">
                        {{ option.date === today ? t('tutor.booking.today') : format.weekday(noon) }}
                      </span>
                      <span class="font-display text-[20px] font-black">{{ format.dayNumber(noon) }}</span>
                    </button>
                  }
                </div>
                @if (slotGroups(); as groups) {
                  @for (group of groups; track group.label) {
                    <h3 class="mt-3 mb-2 font-display text-label font-extrabold text-ink-muted">{{ t(group.label) }}</h3>
                    <div class="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
                      @for (option of group.slots; track option.startAt) {
                        <button
                          type="button"
                          [attr.aria-pressed]="option.startAt === slot()?.startAt"
                          (click)="slot.set(option)"
                          class="min-h-tap-min rounded-sm border border-line-strong bg-surface font-semibold tabular-nums hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
                        >
                          {{ option.localStart }}
                        </button>
                      }
                    </div>
                  } @empty {
                    <div role="status" class="grid justify-items-center gap-1 py-8 text-center">
                      <p class="font-display text-subheading">{{ t('tutor.booking.noSlots') }}</p>
                      <p class="text-ink-muted">{{ t('tutor.booking.noSlotsText') }}</p>
                    </div>
                  }
                } @else {
                  <vc-load-state class="mt-3 block" [error]="availability.error()" (retry)="availability.reload()" />
                }
                @if (slot(); as chosen) {
                  <div class="sticky bottom-0 bg-bg py-3">
                    <button hlmBtn size="block" type="button" (click)="go(index() + 1)">
                      {{ t('tutor.booking.continueWith', { time: chosen.localStart }) }}
                    </button>
                  </div>
                }
              } @else {
                <vc-load-state [error]="hours.error()" (retry)="hours.reload()" />
              }
            }
            @case ('review') {
              <h2 #heading tabindex="-1" [class]="headingClass">{{ t('tutor.booking.review') }}</h2>
              <dl class="divide-y divide-line rounded-lg border border-line bg-surface px-3.5">
                @for (row of summary(); track row.label) {
                  <div class="flex justify-between gap-3 py-2.5">
                    <dt class="text-ink-muted">{{ t(row.label) }}</dt>
                    <dd class="text-right font-bold">{{ row.value }}</dd>
                  </div>
                }
              </dl>
              <label for="booking-reason" class="mt-4 mb-1.5 block text-label">{{ t('tutor.booking.reason') }}</label>
              <textarea
                hlmInput
                #reasonBox
                id="booking-reason"
                class="h-auto py-2"
                rows="3"
                maxlength="500"
                aria-describedby="booking-reason-hint"
                [value]="reason()"
                (input)="reason.set(reasonBox.value)"
              ></textarea>
              <p id="booking-reason-hint" class="mt-1 text-small text-ink-muted">{{ t('tutor.booking.reasonHint') }}</p>
              <p class="mt-4 rounded-lg bg-surface-sunk p-4">{{ t(substitui() ? 'tutor.booking.changeNote' : 'tutor.booking.pendingNote') }}</p>
              @if (failure(); as message) {
                <p role="alert" class="mt-3 rounded-lg bg-danger-soft p-4">{{ message }}</p>
              }
              <button hlmBtn size="block" type="button" class="mt-4" [disabled]="busy()" (click)="send()">
                @if (busy()) {
                  <hlm-spinner [aria-label]="t('tutor.booking.sending')" />{{ t('tutor.booking.sending') }}
                } @else {
                  {{ t('tutor.booking.send') }}
                }
              </button>
            }
          }
        } @else {
          <section class="grid justify-items-center gap-3 py-9 text-center">
            <h2 class="font-display text-heading">{{ t('tutor.animal.emptyTitle') }}</h2>
            <p class="max-w-[34ch] text-ink-muted">{{ t('tutor.animal.emptyText') }}</p>
            <a hlmBtn routerLink="/tutor/animais/novo">{{ t('tutor.animal.add') }}</a>
          </section>
        }
      } @else {
        <vc-load-state class="mt-4 block" [error]="animals.error()" (retry)="animals.reload()" />
      }
    </main>
  `,
})
export class BookingPage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly iconButton = 'flex size-11 items-center justify-center rounded-pill hover:bg-surface-sunk';
  protected readonly headingClass = 'mb-3 font-display text-heading outline-none';
  protected readonly choice =
    'mb-2 flex w-full items-center gap-3 rounded-lg border border-line bg-surface p-3.5 text-left hover:border-brand';

  /** Query parameter: the animal to book for. */
  readonly animal = input<string>();
  /** Query parameter: the reservation whose time is changing. */
  readonly substitui = input<string>();
  protected readonly today = clinicToday();

  protected readonly animals = injectAnimals();
  protected readonly services = loaded(rxResource({ stream: () => this.api.services() }));
  protected readonly hours = loaded(rxResource({ stream: () => this.api.clinicHours() }));

  protected readonly replaced = loaded(
    rxResource({ params: () => this.substitui(), stream: ({ params }) => this.api.reservation(params) }),
  );
  protected readonly canReplace = computed(() => {
    const old = this.replaced.data();
    return !!old?.service && isActive(old) && !!this.animals.data()?.some((a) => a.id === old.animalId);
  });
  protected readonly exit = computed(() => (this.substitui() ? `/tutor/marcacoes/${this.substitui()}` : '/tutor'));

  private readonly pickedAnimal = signal<string | null>(null);
  private readonly service = linkedSignal<Pick<ServiceItem, 'id' | 'name'> | null>(() => this.replaced.data()?.service ?? null);
  private readonly pickedDay = signal<string | null>(null);
  protected readonly slot = signal<Slot | null>(null);
  protected readonly reason = linkedSignal(() => this.replaced.data()?.reason ?? '');
  protected readonly index = signal(0);
  protected readonly busy = signal(false);
  protected readonly slotTaken = signal(false);
  protected readonly failure = signal<string | null>(null);

  /** The only animal, or the valid one in the URL: then there is nothing to ask. */
  private readonly presetAnimal = computed(() => {
    const list = this.animals.data() ?? [];
    const old = this.replaced.data();
    if (old) return list.find((a) => a.id === old.animalId);
    return list.length === 1 ? list[0] : list.find((a) => a.id === this.animal());
  });
  private readonly chosenAnimal = computed(
    () => this.presetAnimal() ?? this.animals.data()?.find((a) => a.id === this.pickedAnimal()),
  );
  protected readonly steps = computed<Step[]>(() => {
    if (this.substitui()) return ['slot', 'review'];
    return this.presetAnimal() ? ['service', 'slot', 'review'] : ['animal', 'service', 'slot', 'review'];
  });
  protected readonly step = computed(() => this.steps()[this.index()]);

  protected readonly days = computed(() => {
    const hours = this.hours.data();
    return hours ? bookingDays(hours.days, DAYS_SHOWN) : null;
  });
  protected readonly day = computed(() => this.pickedDay() ?? this.days()?.find((d) => d.open)?.date ?? null);

  protected readonly availability = loaded(
    rxResource({
      params: () => {
        const date = this.day();
        const serviceId = this.service()?.id;
        return date && serviceId ? { date, serviceId } : undefined;
      },
      stream: ({ params }) => this.api.availability(params.date, params.serviceId),
    }),
  );
  protected readonly slotGroups = computed(() => {
    const availability = this.availability.data();
    if (!availability) return null;
    const slots = mergeSlots(availability);
    return (
      [
        { label: 'tutor.booking.morning', slots: slots.filter((s) => s.localStart < '13:00') },
        { label: 'tutor.booking.afternoon', slots: slots.filter((s) => s.localStart >= '13:00') },
      ] as const
    ).filter((group) => group.slots.length);
  });

  protected readonly summary = computed(() => {
    const slot = this.slot();
    return [
      { label: 'tutor.booking.forAnimal', value: this.chosenAnimal()?.name },
      { label: 'tutor.booking.forService', value: this.service()?.name },
      { label: 'tutor.booking.when', value: slot && `${this.format.longDate(slot.startAt)} · ${slot.localStart}` },
      { label: 'tutor.reservation.professional', value: this.t('tutor.booking.clinicChooses') },
    ] as const;
  });

  protected pickAnimal(id: string): void {
    this.pickedAnimal.set(id);
    this.go(this.index() + 1);
  }

  protected pickService(service: ServiceItem): void {
    this.service.set(service);
    this.slot.set(null);
    this.go(this.index() + 1);
  }

  protected pickDay(date: string): void {
    this.pickedDay.set(date);
    this.slot.set(null);
  }

  protected back(): void {
    if (this.index() === 0) void this.router.navigateByUrl(this.exit());
    else this.go(this.index() - 1);
  }

  /** Each step is a new screen for keyboard and screen-reader users, so focus moves to its heading. */
  protected go(index: number): void {
    this.index.set(index);
    this.slotTaken.set(false);
    this.failure.set(null);
    afterNextRender(
      () => {
        this.heading()?.nativeElement.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      },
      { injector: this.injector },
    );
  }

  protected async send(): Promise<void> {
    const animal = this.chosenAnimal();
    const service = this.service();
    const slot = this.slot();
    const old = this.substitui();
    if (this.busy() || !animal || !service || !slot) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      const reservation = await firstValueFrom(
        this.api.createReservation({
          animalId: animal.id,
          serviceId: service.id,
          startAt: slot.startAt,
          reason: this.reason().trim() || null,
        }),
      );
      // The new request exists from here on, so a failure to cancel must not look like it was not sent.
      const cancelled = !old || (await this.cancelOld(old));
      await this.router.navigate(['/tutor/marcacoes', reservation.id], {
        queryParams: { novo: 1, ...(cancelled ? {} : { anterior: old }) },
        replaceUrl: true,
      });
    } catch (error: unknown) {
      const apiError = toApiError(error);
      // INVALID_VALUE: the time passed while the page was open, or it is no longer within the clinic hours.
      if (apiError.status === 409 || apiError.errorMetadata === 'INVALID_VALUE') {
        this.slot.set(null);
        this.go(this.steps().indexOf('slot'));
        this.slotTaken.set(true);
        this.availability.reload();
      } else {
        this.failure.set(genericErrorMessage(apiError, this.i18n));
      }
    } finally {
      this.busy.set(false);
    }
  }

  private async cancelOld(id: string): Promise<boolean> {
    try {
      await firstValueFrom(this.api.cancelReservation(id));
      return true;
    } catch {
      return false;
    }
  }
}
