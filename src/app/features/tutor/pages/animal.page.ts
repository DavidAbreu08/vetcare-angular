import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { BackLink } from '../../../shared/back-link';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { AnimalHealth } from '../ui/animal-health';
import { AnimalTutors } from '../ui/animal-tutors';
import { AnimalVisits } from '../ui/animal-visits';

const SECTIONS = [
  { id: 'perfil', label: 'tutor.animal.profile' },
  { id: 'saude', label: 'tutor.health.title' },
  { id: 'consultas', label: 'tutor.visits.title' },
  { id: 'tutores', label: 'tutor.tutors.title' },
] as const;

/** Animal: profile, health, visits and tutors. The section is in the URL, so it survives a reload. */
@Component({
  selector: 'vc-tutor-animal',
  imports: [RouterLink, HlmButton, AnimalAvatar, BackLink, LoadState, AnimalHealth, AnimalVisits, AnimalTutors],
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
        <div class="min-w-0">
          <h1 class="font-display text-title break-words">{{ a.name }}</h1>
          <p class="text-ink-muted">{{ format.summary(a) }}</p>
        </div>
      </div>
      <nav [attr.aria-label]="a.name" class="mb-4 flex gap-1 overflow-x-auto rounded-md bg-surface-sunk p-1">
        @for (option of sections; track option.id) {
          <a
            [routerLink]="['/tutor/animais', a.id]"
            [queryParams]="option.id === 'perfil' ? {} : { ver: option.id }"
            [replaceUrl]="true"
            [attr.aria-current]="section() === option.id ? 'page' : null"
            class="flex min-h-tap-min flex-1 items-center justify-center rounded-sm px-2 text-label font-bold whitespace-nowrap text-ink-muted hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-1"
          >
            {{ t(option.label) }}
          </a>
        }
      </nav>

      @switch (section()) {
        @case ('saude') {
          <vc-animal-health [animalId]="a.id" />
        }
        @case ('consultas') {
          <vc-animal-visits [animalId]="a.id" />
        }
        @case ('tutores') {
          <vc-animal-tutors [animal]="a" (changed)="animal.reload()" />
        }
        @default {
          <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg border border-line bg-surface p-4">
            @for (fact of facts(); track fact.label) {
              <dt class="text-ink-muted">{{ t(fact.label) }}</dt>
              <dd class="font-semibold break-words">{{ fact.value }}</dd>
            }
          </dl>
          @if (!a.isVerified) {
            <p class="mt-3 text-small text-ink-muted">{{ t('tutor.animal.unverified') }}</p>
          }
          <div class="mt-4 grid gap-2">
            <a hlmBtn size="block" routerLink="/tutor/marcar" [queryParams]="{ animal: a.id }">
              {{ t('tutor.animal.bookFor', { name: a.name }) }}
            </a>
            <a hlmBtn variant="outline" size="block" [routerLink]="['/tutor/animais', a.id, 'editar']">{{ t('tutor.animal.edit') }}</a>
          </div>
        }
      }
    } @else {
      <vc-load-state [error]="animal.error()" [notFound]="t('tutor.animal.notFound')" (retry)="animal.reload()" />
    }
  `,
})
export class AnimalPage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  private readonly api = inject(TutorApi);
  protected readonly sections = SECTIONS;
  /** Route parameter. */
  readonly id = input.required<string>();
  /** Query parameter: the section to show. */
  readonly ver = input<string>();
  /** Query parameter set right after creating the animal. */
  readonly novo = input<string>();
  protected readonly section = computed(() => SECTIONS.find((s) => s.id === this.ver())?.id ?? 'perfil');
  protected readonly animal = loaded(rxResource({ params: () => this.id(), stream: ({ params }) => this.api.animal(params) }));

  protected readonly facts = computed(() => {
    const a = this.animal.data();
    if (!a) return [];
    return (
      [
        { label: 'tutor.animal.species', value: a.species.name },
        { label: 'tutor.animal.breed', value: a.breed },
        { label: 'tutor.animal.sex', value: this.format.sex(a.sex) },
        {
          label: 'tutor.animal.neutered',
          value: a.isNeutered === null ? null : this.t(a.isNeutered ? 'tutor.animal.yes' : 'tutor.animal.no'),
        },
        { label: 'tutor.animal.birthDate', value: a.birthDate && this.format.birthDate(a.birthDate) },
        { label: 'tutor.animal.colorShort', value: a.color },
        { label: 'tutor.animal.microchip', value: a.microchipNumber },
      ] as const
    ).filter((fact) => fact.value);
  });
}
