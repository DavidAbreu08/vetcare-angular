import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucidePlus } from '@ng-icons/lucide';
import { injectT } from '../../../core/i18n/i18n';
import { TutorFormat } from '../data/tutor-format';
import { injectAnimals } from '../data/tutor-resources';
import { AnimalAvatar } from '../../../shared/animal-avatar';
import { LoadState } from '../../../shared/load-state';

@Component({
  selector: 'vc-tutor-animals',
  imports: [RouterLink, NgIcon, AnimalAvatar, LoadState],
  providers: [provideIcons({ lucideChevronRight, lucidePlus })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="mb-4 font-display text-title text-ink">{{ t('tutor.animal.title') }}</h1>
    @if (animals.data(); as list) {
      @if (list.length) {
        <ul class="grid gap-2.5">
          @for (animal of list; track animal.id) {
            <li>
              <a
                [routerLink]="['/tutor/animais', animal.id]"
                class="flex items-center gap-3 rounded-lg border border-line bg-surface p-3 hover:border-brand"
              >
                <vc-animal-avatar [name]="animal.name" />
                <span class="min-w-0 flex-1">
                  <span class="block font-display font-extrabold">{{ animal.name }}</span>
                  <span class="block text-small text-ink-muted">{{ format.summary(animal) }}</span>
                </span>
                <ng-icon name="lucideChevronRight" size="18" class="text-ink-faint" aria-hidden="true" />
              </a>
            </li>
          }
        </ul>
      } @else {
        <section class="grid justify-items-center gap-2 py-9 text-center">
          <h2 class="font-display text-heading">{{ t('tutor.animal.emptyTitle') }}</h2>
          <p class="max-w-[34ch] text-ink-muted">{{ t('tutor.animal.emptyText') }}</p>
        </section>
      }
      <a
        routerLink="/tutor/animais/novo"
        class="mt-2.5 flex min-h-16 items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong font-bold text-brand-on-soft hover:bg-brand-soft"
      >
        <ng-icon name="lucidePlus" size="18" aria-hidden="true" />{{ t('tutor.animal.add') }}
      </a>
    } @else {
      <vc-load-state [error]="animals.error()" (retry)="animals.reload()" />
    }
  `,
})
export class AnimalsPage {
  protected readonly t = injectT();
  protected readonly format = inject(TutorFormat);
  protected readonly animals = injectAnimals();
}
