import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';

/** One-field form to add a named entry. The parent empties it with `clear()` once it is saved. */
@Component({
  selector: 'vc-add-name',
  imports: [HlmButton, HlmInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <form (submit)="submit($event, field)" class="flex flex-wrap items-end gap-2">
      <div class="grid min-w-0 flex-1 basis-48 gap-1.5">
        <label [for]="fieldId()" class="text-label font-semibold">{{ label() }}</label>
        <input hlmInput [id]="fieldId()" #field [value]="value()" (input)="value.set(field.value)" maxlength="255" autocomplete="off" />
      </div>
      <button hlmBtn type="submit" variant="outline" [disabled]="busy()">{{ action() }}</button>
    </form>
  `,
})
export class AddName {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly action = input.required<string>();
  readonly busy = input(false);
  readonly add = output<string>();
  protected readonly value = signal('');

  clear(): void {
    this.value.set('');
  }

  protected submit(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    const name = this.value().trim();
    if (!name) field.focus();
    else if (!this.busy()) this.add.emit(name);
  }
}
