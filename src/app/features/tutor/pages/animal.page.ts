import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { loaded } from '../../../shared/loaded';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { BackLink } from '../../../shared/back-link';
import { LoadState } from '../../../shared/load-state';

/** Animal profile. TODO: health (measurements), visits and co-tutors, once there is data to show. */
@Component({
  selector: 'vc-tutor-animal',
  imports: [RouterLink, HlmButton, AnimalAvatar, BackLink, LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-back-link to="/tutor/animais" [label]="t('tutor.animal.title')" />
    @if (animal.data(); as a) {
      @if (novo()) {
        <p role="status" class="mb-4 rounded-lg bg-status-done-bg p-4 font-semibold text-status-done">
          {{ t('tutor.animal.saved', { name: a.name }) }}
        </p>
      }
      <div class="mb-4 flex items-center gap-3.5">
        <vc-animal-avatar [name]="a.name" />
        <div>
          <h1 class="font-display text-title">{{ a.name }}</h1>
          <p class="text-ink-muted">{{ format.summary(a) }}</p>
        </div>
      </div>
      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg border border-line bg-surface p-4">
        @for (fact of facts(); track fact.label) {
          <dt class="text-ink-muted">{{ t(fact.label) }}</dt>
          <dd class="font-semibold">{{ fact.value }}</dd>
        }
      </dl>
      <a hlmBtn size="block" class="mt-4" routerLink="/tutor/marcar" [queryParams]="{ animal: a.id }">
        {{ t('tutor.animal.bookFor', { name: a.name }) }}
      </a>
    } @else {
      <vc-load-state [error]="animal.error()" [notFound]="t('tutor.animal.notFound')" (retry)="animal.reload()" />
    }
  `,
})
export class AnimalPage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly api = inject(TutorApi);
  /** Route parameter. */
  readonly id = input.required<string>();
  /** Query parameter set right after creating the animal. */
  readonly novo = input<string>();
  protected readonly animal = loaded(rxResource({ params: () => this.id(), stream: ({ params }) => this.api.animal(params) }));

  protected readonly facts = computed(() => {
    const a = this.animal.data();
    if (!a) return [];
    return (
      [
        { label: 'tutor.animal.species', value: a.species },
        { label: 'tutor.animal.breed', value: a.breed },
        { label: 'tutor.animal.sex', value: this.format.sex(a.sex) },
        { label: 'tutor.animal.birthDate', value: a.birthDate && this.format.birthDate(a.birthDate) },
        { label: 'tutor.animal.colorShort', value: a.color },
        { label: 'tutor.animal.microchip', value: a.microchip },
      ] as const
    ).filter((fact) => fact.value);
  });
}
