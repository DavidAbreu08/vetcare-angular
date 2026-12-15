import { ChangeDetectionStrategy, Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { HlmButton } from '@ui/button';
import { injectT } from '../../../core/i18n/i18n';
import { CatalogItem } from '../../../shared/read';

/** Asks before deleting an entry: the parent calls `ask()` and deletes on `confirmed`. */
@Component({
  selector: 'vc-confirm-delete',
  imports: [HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      [attr.aria-labelledby]="headingId()"
      class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg bg-surface p-5 text-ink shadow-2 backdrop:bg-black/50"
    >
      <h2 [id]="headingId()" class="font-display text-heading break-words">
        {{ t('manage.deleteTitle', { name: item()?.name ?? '' }) }}
      </h2>
      <p class="mt-2 text-ink-muted">{{ t('manage.deleteText') }}</p>
      <div class="mt-5 grid gap-2">
        <button hlmBtn variant="destructive" size="block" type="button" (click)="confirm()">{{ t('manage.delete') }}</button>
        <button hlmBtn variant="outline" size="block" type="button" (click)="dialog.close()">{{ t('manage.cancel') }}</button>
      </div>
    </dialog>
  `,
})
export class ConfirmDelete {
  protected readonly t = injectT();
  readonly headingId = input.required<string>();
  readonly confirmed = output<CatalogItem>();
  protected readonly item = signal<CatalogItem | null>(null);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  ask(item: CatalogItem): void {
    this.item.set(item);
    this.dialog().nativeElement.showModal();
  }

  protected confirm(): void {
    const item = this.item();
    this.dialog().nativeElement.close();
    if (item) this.confirmed.emit(item);
  }
}
