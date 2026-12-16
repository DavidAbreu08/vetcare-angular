import { Directive, ElementRef, inject } from '@angular/core';
import {
  BrnPopover,
  provideBrnPopoverConfig,
  provideBrnPopoverDefaultOptions,
} from '@spartan-ng/brain/popover';
import { BrnSelect } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';

/**
 * Select of one value, bound with `[(value)]` or with a form directive (`formControlName`).
 *
 * When the value is not the text to show (an id, for example), pass `itemToString`: the trigger and the
 * search by typing both use it. The empty choice is an item with the value `''`, never `null`.
 */
@Directive({
  selector: '[hlmSelect],hlm-select',
  exportAs: 'hlmSelect',
  providers: [
    provideBrnPopoverConfig({ align: 'start' }),
    provideBrnPopoverDefaultOptions({ role: null }),
  ],
  hostDirectives: [
    {
      directive: BrnSelect,
      inputs: ['disabled', 'value', 'isItemEqualToValue', 'itemToString'],
      outputs: ['valueChange'],
    },
    {
      directive: BrnPopover,
      inputs: ['align'],
      outputs: ['stateChanged', 'closed'],
    },
  ],
  host: { 'data-slot': 'select' },
})
export class HlmSelect {
  private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    classes(() => 'block min-w-0');
  }

  /** What the list needs to know about the page around the select. Only call it in the browser. */
  surroundings(): { density: string | null; label: string | null } {
    const labels = this._element.querySelector('button')?.labels ?? [];
    return {
      density: this._element.closest('[data-density]')?.getAttribute('data-density') ?? null,
      label: Array.from(labels, (label) => label.textContent.trim()).join(' ') || null,
    };
  }
}
