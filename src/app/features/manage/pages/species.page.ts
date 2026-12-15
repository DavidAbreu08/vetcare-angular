import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';
import { AddName } from '../ui/add-name';
import { ActionNotice, EmptyState } from '../ui/notices';
import { SpeciesItem } from '../ui/species-item';

@Component({
  selector: 'vc-manage-species',
  imports: [LoadState, AddName, ActionNotice, EmptyState, SpeciesItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="mb-4 font-display text-title">{{ t('manage.species.title') }}</h1>
    <vc-add-name
      #speciesForm
      class="mb-3 max-w-md"
      fieldId="species-name"
      [label]="t('manage.species.speciesName')"
      [action]="t('manage.species.add')"
      [busy]="action.busy()"
      (add)="add($event)"
    />
    <vc-action-notice class="mb-5" [failure]="action.failure()" />
    @if (species.data(); as list) {
      @if (list.length) {
        <ul class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          @for (item of list; track item.id) {
            <li><vc-species-item [species]="item" (removed)="species.reload()" /></li>
          }
        </ul>
      } @else {
        <vc-empty-state [heading]="t('manage.species.emptyTitle')" [text]="t('manage.species.emptyText')" />
      }
    } @else {
      <vc-load-state [error]="species.error()" (retry)="species.reload()" />
    }
  `,
})
export class SpeciesPage {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  protected readonly action = injectAction();
  private readonly speciesForm = viewChild.required<AddName>('speciesForm');
  protected readonly species = loaded(rxResource({ stream: () => this.api.species() }));

  protected async add(name: string): Promise<void> {
    if (await this.action.run(this.api.createSpecies(name), this.t('manage.species.duplicate'))) {
      this.speciesForm().clear();
      this.species.reload();
    }
  }
}
