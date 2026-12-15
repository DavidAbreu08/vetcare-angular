import { ChangeDetectionStrategy, Component, inject, input, output, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { CatalogItem } from '../../../shared/read';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';
import { AddName } from './add-name';
import { ConfirmDelete } from './confirm-delete';
import { ActionNotice } from './notices';

/** A species that opens to show its breeds, read only then. */
@Component({
  selector: 'vc-species-item',
  imports: [HlmButton, LoadState, AddName, ActionNotice, ConfirmDelete],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <details #box (toggle)="open.set(box.open)">
      <summary class="min-h-tap-min cursor-pointer px-4 py-3 font-display font-extrabold break-words -outline-offset-2 hover:bg-surface-sunk">
        {{ species().name }}
      </summary>
      <div class="grid gap-4 border-t border-line bg-surface-sunk px-4 py-4">
        <section class="grid gap-2">
          <h2 class="text-label font-semibold">{{ t('manage.species.breeds') }}</h2>
          @if (breeds.data(); as list) {
            @if (list.length) {
              <ul class="flex flex-wrap gap-2">
                @for (breed of list; track breed.id) {
                  <li class="flex items-center gap-1 rounded-pill border border-line bg-surface pl-3">
                    <span class="min-w-0 break-words">{{ breed.name }}</span>
                    <button
                      type="button"
                      class="flex size-9 items-center justify-center rounded-pill text-ink-muted hover:text-danger"
                      [disabled]="action.busy()"
                      [attr.aria-label]="t('manage.deleteItem', { name: breed.name })"
                      (click)="deletion.ask(breed)"
                    >
                      ✕
                    </button>
                  </li>
                }
              </ul>
            } @else {
              <p class="text-small text-ink-muted">{{ t('manage.species.noBreeds') }}</p>
            }
          } @else {
            <vc-load-state [error]="breeds.error()" (retry)="breeds.reload()" />
          }
        </section>
        <vc-add-name
          #breedForm
          class="max-w-md"
          [fieldId]="'breed-' + species().id"
          [label]="t('manage.species.breedName')"
          [action]="t('manage.species.addBreed')"
          [busy]="action.busy()"
          (add)="addBreed($event)"
        />
        <vc-action-notice [failure]="action.failure()" />
        <button hlmBtn variant="destructive" type="button" class="justify-self-start" [disabled]="action.busy()" (click)="deletion.ask(species())">
          {{ t('manage.deleteItem', { name: species().name }) }}
        </button>
        <vc-confirm-delete #deletion [headingId]="'delete-' + species().id" (confirmed)="remove($event)" />
      </div>
    </details>
  `,
})
export class SpeciesItem {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  protected readonly action = injectAction();
  readonly species = input.required<CatalogItem>();
  readonly removed = output<void>();
  protected readonly open = signal(false);
  private readonly breedForm = viewChild.required<AddName>('breedForm');
  protected readonly breeds = loaded(
    rxResource({
      params: () => (this.open() ? this.species().id : undefined),
      stream: ({ params }) => this.api.breeds(params),
    }),
  );

  protected async addBreed(name: string): Promise<void> {
    if (await this.action.run(this.api.createBreed(this.species().id, name), this.t('manage.species.duplicate'))) {
      this.breedForm().clear();
      this.breeds.reload();
    }
  }

  protected remove(item: CatalogItem): Promise<void> {
    return item.id === this.species().id ? this.removeSpecies() : this.removeBreed(item);
  }

  private async removeBreed(breed: CatalogItem): Promise<void> {
    if (await this.action.run(this.api.deleteBreed(breed.id), this.t('manage.species.inUse', { name: breed.name }))) {
      this.breeds.reload();
    }
  }

  private async removeSpecies(): Promise<void> {
    const { id, name } = this.species();
    if (await this.action.run(this.api.deleteSpecies(id), this.t('manage.species.inUse', { name }))) this.removed.emit();
  }
}
