import { Directive } from '@angular/core';
import { BrnSelectGroup } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';

@Directive({
  selector: '[hlmSelectGroup],hlm-select-group',
  exportAs: 'hlmSelectGroup',
  hostDirectives: [BrnSelectGroup],
  host: { 'data-slot': 'select-group' },
})
export class HlmSelectGroup {
  constructor() {
    classes(() => 'block not-first:mt-1 not-first:border-t not-first:border-border not-first:pt-1');
  }
}
