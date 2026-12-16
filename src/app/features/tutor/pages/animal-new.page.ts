import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { BackLink } from '../../../shared/back-link';
import { TutorApi } from '../data/tutor-api';
import { AnimalInput } from '../data/tutor.models';
import { AnimalForm } from '../ui/animal-form';

@Component({
  selector: 'vc-tutor-animal-new',
  imports: [BackLink, AnimalForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-back-link to="/tutor/animais" [label]="t('tutor.animal.title')" />
    <h1 class="mb-4 font-display text-title">{{ t('tutor.animal.newTitle') }}</h1>
    <vc-animal-form [busy]="busy()" [failure]="failure()" (save)="create($event)" />
  `,
})
export class AnimalNewPage {
  protected readonly t = injectT();
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  protected readonly busy = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected async create(input: AnimalInput): Promise<void> {
    const ownerId = this.session.user()?.id;
    if (this.busy() || !ownerId) return;
    this.busy.set(true);
    this.failure.set(null);
    try {
      const animal = await firstValueFrom(this.api.createAnimal({ ...input, ownerId }));
      await this.router.navigate(['/tutor/animais', animal.id], { queryParams: { novo: 1 }, replaceUrl: true });
    } catch (error: unknown) {
      this.failure.set(genericErrorMessage(toApiError(error), this.i18n));
    } finally {
      this.busy.set(false);
    }
  }
}
