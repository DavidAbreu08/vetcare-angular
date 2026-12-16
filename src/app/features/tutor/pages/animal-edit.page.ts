import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { BackLink } from '../../../shared/back-link';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { TutorApi } from '../data/tutor-api';
import { Animal, AnimalInput, changedFields } from '../data/tutor.models';
import { AnimalForm } from '../ui/animal-form';

@Component({
  selector: 'vc-tutor-animal-edit',
  imports: [BackLink, LoadState, AnimalForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-back-link [to]="'/tutor/animais/' + id()" [label]="animal.data()?.name ?? t('tutor.back')" />
    <h1 class="mb-4 font-display text-title">{{ t('tutor.animal.editTitle') }}</h1>
    @if (animal.data(); as a) {
      <vc-animal-form [animal]="a" [busy]="busy()" [failure]="failure()" (save)="update(a, $event)" />
    } @else {
      <vc-load-state [error]="animal.error()" [notFound]="t('tutor.animal.notFound')" (retry)="animal.reload()" />
    }
  `,
})
export class AnimalEditPage {
  protected readonly t = injectT();
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly router = inject(Router);
  /** Route parameter. */
  readonly id = input.required<string>();
  protected readonly animal = loaded(rxResource({ params: () => this.id(), stream: ({ params }) => this.api.animal(params) }));
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected async update(animal: Animal, input: AnimalInput): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failure.set(null);
    const changes = changedFields(animal, input);
    try {
      if (Object.keys(changes).length) await firstValueFrom(this.api.updateAnimal(animal.id, changes));
      await this.router.navigate(['/tutor/animais', animal.id], { replaceUrl: true });
    } catch (error: unknown) {
      this.failure.set(genericErrorMessage(toApiError(error), this.i18n));
    } finally {
      this.busy.set(false);
    }
  }
}
