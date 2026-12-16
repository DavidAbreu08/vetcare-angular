import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { TutorApi } from '../data/tutor-api';
import { Animal, AnimalTutor } from '../data/tutor.models';

/**
 * Who looks after the animal. The primary tutor may remove the others, and each of them may leave.
 * Adding someone needs their account id, which a tutor has no way to find: the API has no invitation yet.
 */
@Component({
  selector: 'vc-animal-tutors',
  imports: [HlmButton, HlmSpinner, AnimalAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (removed(); as name) {
      <p role="status" class="mb-3 rounded-lg bg-status-done-bg p-4 font-semibold text-status-done">
        {{ t('tutor.tutors.removed', { name }) }}
      </p>
    }
    <ul class="divide-y divide-line rounded-lg border border-line bg-surface px-3.5">
      @for (tutor of animal().tutors; track tutor.user.id) {
        <li class="flex items-center gap-3 py-3">
          <vc-animal-avatar [name]="tutor.user.name" />
          <span class="min-w-0 flex-1">
            <span class="block font-bold break-words">{{ tutor.user.name }}</span>
            <span class="block text-small text-ink-muted">
              {{ t(tutor.isPrimary ? 'tutor.tutors.primary' : 'tutor.tutors.secondary') }}
              @if (isMe(tutor)) {
                · {{ t('tutor.tutors.you') }}
              }
            </span>
          </span>
          @if (canRemove(tutor)) {
            <button
              hlmBtn
              variant="outline"
              type="button"
              [attr.aria-label]="isMe(tutor) ? null : t('tutor.tutors.removeName', { name: tutor.user.name })"
              (click)="ask(tutor)"
            >
              {{ t(isMe(tutor) ? 'tutor.tutors.leave' : 'tutor.tutors.remove') }}
            </button>
          }
        </li>
      }
    </ul>
    <p class="mt-3 text-small text-ink-muted">{{ t('tutor.tutors.note', { name: animal().name }) }}</p>

    <dialog
      #dialog
      aria-labelledby="remove-tutor-title"
      class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-surface p-5 text-ink shadow-2 backdrop:bg-black/50"
    >
      @if (target(); as tutor) {
        @let params = { name: tutor.user.name, animal: animal().name };
        <h2 id="remove-tutor-title" class="font-display text-heading">
          {{ t(isMe(tutor) ? 'tutor.tutors.leaveTitle' : 'tutor.tutors.removeTitle', params) }}
        </h2>
        <p class="mt-2 text-ink-muted">{{ t(isMe(tutor) ? 'tutor.tutors.leaveText' : 'tutor.tutors.removeText', params) }}</p>
        @if (hasReservations()) {
          <p role="alert" class="mt-3 rounded-lg bg-accent-soft p-4 text-on-accent-soft">
            {{ t(isMe(tutor) ? 'tutor.tutors.leaveMoves' : 'tutor.tutors.removeMoves', params) }}
          </p>
        }
        @if (failure(); as message) {
          <p role="alert" class="mt-3 rounded-lg bg-danger-soft p-4">{{ message }}</p>
        }
        <div class="mt-5 grid gap-2">
          <button hlmBtn variant="destructive" size="block" type="button" [disabled]="busy()" (click)="remove(tutor)">
            @if (busy()) {
              <hlm-spinner [aria-label]="t('common.loading')" />
            }
            {{ t(hasReservations() ? 'tutor.tutors.moveAndGo' : isMe(tutor) ? 'tutor.tutors.leave' : 'tutor.tutors.remove') }}
          </button>
          <button hlmBtn variant="outline" size="block" type="button" (click)="dialog.close()">{{ t('tutor.reservation.keep') }}</button>
        </div>
      }
    </dialog>
  `,
})
export class AnimalTutors {
  protected readonly t = injectT();
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly router = inject(Router);
  private readonly session = inject(SessionStore);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly animal = input.required<Animal>();
  readonly changed = output<void>();

  protected readonly target = signal<AnimalTutor | null>(null);
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);
  /** The API refused because of open reservations: the next try moves them to the primary tutor. */
  protected readonly hasReservations = signal(false);
  protected readonly removed = signal<string | null>(null);
  private readonly iAmPrimary = computed(() => this.animal().tutors.some((tutor) => tutor.isPrimary && this.isMe(tutor)));

  protected isMe(tutor: AnimalTutor): boolean {
    return tutor.user.id === this.session.user()?.id;
  }

  protected canRemove(tutor: AnimalTutor): boolean {
    return !tutor.isPrimary && (this.iAmPrimary() || this.isMe(tutor));
  }

  protected ask(tutor: AnimalTutor): void {
    this.target.set(tutor);
    this.failure.set(null);
    this.hasReservations.set(false);
    this.removed.set(null);
    this.dialog().nativeElement.showModal();
  }

  protected async remove(tutor: AnimalTutor): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      await firstValueFrom(this.api.removeTutor(this.animal().id, tutor.user.id, this.hasReservations()));
      this.dialog().nativeElement.close();
      if (this.isMe(tutor)) {
        // The animal is no longer visible to this person.
        await this.router.navigateByUrl('/tutor/animais', { replaceUrl: true });
        return;
      }
      this.removed.set(tutor.user.name);
      this.changed.emit();
    } catch (error: unknown) {
      const apiError = toApiError(error);
      if (apiError.status === 409 && !this.hasReservations()) this.hasReservations.set(true);
      else this.failure.set(genericErrorMessage(apiError, this.i18n));
    } finally {
      this.busy.set(false);
    }
  }
}
