import type { BooleanInput } from '@angular/cdk/coercion';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { BrnFieldControl, BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnSelectTrigger, injectBrnSelectBase } from '@spartan-ng/brain/select';

@Component({
  selector: 'hlm-select-trigger',
  exportAs: 'hlmSelectTrigger',
  imports: [NgIcon, BrnSelectTrigger, BrnFieldControlDescribedBy],
  providers: [provideIcons({ lucideChevronDown })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ARIA set by the consumer goes to the button, not to this element.
  host: { class: 'block', '[attr.aria-describedby]': 'null', '[attr.aria-invalid]': 'null' },
  // The button looks like hlmInput. The focus ring also marks the open select, whichever way it was opened.
  template: `
    <button
      brnSelectTrigger
      brnFieldControlDescribedBy
      data-slot="select-trigger"
      [id]="buttonId()"
      class="group/select-trigger dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-expanded:border-ring aria-expanded:ring-ring/50 data-[matches-spartan-invalid=true]:ring-destructive/20 dark:data-[matches-spartan-invalid=true]:ring-destructive/40 data-[matches-spartan-invalid=true]:border-destructive dark:data-[matches-spartan-invalid=true]:border-destructive/50 bg-card flex h-(--control-h) w-full min-w-0 items-center gap-2 rounded-md border px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 aria-expanded:ring-3 data-[matches-spartan-invalid=true]:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0"
      [forceInvalid]="forceInvalid()"
      [aria-invalid]="ariaInvalidInput()"
      [aria-describedby]="ariaDescribedBy()"
      (blur)="_markTouched()"
    >
      <ng-content />
      <ng-icon
        name="lucideChevronDown"
        color="var(--ink-muted)"
        class="text-[length:--spacing(4)] transition-transform group-aria-expanded/select-trigger:rotate-180"
        aria-hidden="true"
      />
    </button>
  `,
})
export class HlmSelectTrigger {
  private static _id = 0;

  private readonly _select = injectBrnSelectBase();
  private readonly _fieldControl = inject(BrnFieldControl, { optional: true });

  /** The id of the button: the one a `<label for>` outside `hlmField` points to. */
  public readonly buttonId = input<string>(`hlm-select-trigger-${HlmSelectTrigger._id++}`);

  /** Whether to force the trigger into an invalid state. */
  public readonly forceInvalid = input<boolean, BooleanInput>(false, {
    transform: booleanAttribute,
  });

  /** Manual override for aria-invalid. When not set, it follows the state of the form control. */
  public readonly ariaInvalidInput = input<boolean | undefined, BooleanInput>(undefined, {
    transform: (v: BooleanInput) => (v === '' || v === undefined ? undefined : booleanAttribute(v)),
    alias: 'aria-invalid',
  });

  public readonly ariaDescribedBy = input<string | null>(null, { alias: 'aria-describedby' });

  /** BrnSelect only reports "touched" when the list closes; leaving the field without opening it counts too. */
  protected _markTouched(): void {
    if (!this._select.isExpanded()) this._fieldControl?.ngControl?.control?.markAsTouched();
  }
}
