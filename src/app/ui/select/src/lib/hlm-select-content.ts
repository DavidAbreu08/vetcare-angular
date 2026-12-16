import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { BrnSelectContent, BrnSelectList } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';
import { HlmSelect } from './hlm-select';

@Component({
  selector: 'hlm-select-content',
  exportAs: 'hlmSelectContent',
  imports: [BrnSelectList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [BrnSelectContent],
  host: { 'data-slot': 'select-content', '[attr.data-density]': '_surroundings.density' },
  template: `
    <div brnSelectList class="flex flex-col" [attr.aria-label]="_surroundings.label">
      <ng-content />
    </div>
  `,
})
export class HlmSelectContent {
  /** The overlay is outside the element that sets the density, so it is read each time the list opens. */
  protected readonly _surroundings = inject(HlmSelect).surroundings();

  constructor() {
    const list = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // BrnSelect scrolls to the selected item before the rows have their final height.
    afterNextRender(() => {
      const selected = list.querySelector<HTMLElement>('[aria-selected=true]');
      if (selected) list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
    });
    classes(
      () =>
        // The margin is the gap to the trigger. As an overlay offset, it would push the list past a short viewport.
        'my-1.5 bg-popover text-popover-foreground border-input shadow-2 relative block max-h-80 w-(--brn-select-width) min-w-48 overflow-x-hidden overflow-y-auto overscroll-contain rounded-md border p-1 duration-100 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
    );
  }
}
