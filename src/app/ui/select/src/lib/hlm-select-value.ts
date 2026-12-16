import { Directive } from '@angular/core';
import { BrnSelectValue } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';

@Directive({
  selector: '[hlmSelectValue],hlm-select-value',
  exportAs: 'hlmSelectValue',
  hostDirectives: [{ directive: BrnSelectValue, inputs: ['placeholder'] }],
  host: { 'data-slot': 'select-value' },
})
export class HlmSelectValue {
  constructor() {
    // Zero width plus flex-1: a long text is cut instead of widening the form around it.
    classes(() => 'data-placeholder:text-muted-foreground w-0 flex-1 truncate text-start');
  }
}
