import { Directive } from '@angular/core';
import { BrnSelectLabel } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';

@Directive({
  selector: '[hlmSelectLabel],hlm-select-label',
  exportAs: 'hlmSelectLabel',
  hostDirectives: [{ directive: BrnSelectLabel, inputs: ['id'] }],
  host: { 'data-slot': 'select-label' },
})
export class HlmSelectLabel {
  constructor() {
    classes(() => 'text-muted-foreground block px-2 pt-2 pb-1 text-xs font-semibold');
  }
}
