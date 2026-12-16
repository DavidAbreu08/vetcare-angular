import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { BrnSelectItem } from '@spartan-ng/brain/select';
import { classes } from '@ui/utils';

@Component({
  selector: 'hlm-select-item',
  exportAs: 'hlmSelectItem',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCheck })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnSelectItem, inputs: ['id', 'disabled', 'value'] }],
  host: { 'data-slot': 'select-item' },
  template: `
    <span class="min-w-0 flex-1 wrap-break-word"><ng-content /></span>
    @if (_active()) {
      <ng-icon name="lucideCheck" color="var(--brand)" class="text-[length:--spacing(4)]" aria-hidden="true" />
    }
  `,
})
export class HlmSelectItem {
  private readonly _brnSelectItem = inject(BrnSelectItem);

  protected readonly _active = this._brnSelectItem.active;

  constructor() {
    classes(
      () =>
        // The first item of a group scrolls with its heading.
        'data-highlighted:bg-brand-soft data-highlighted:text-brand-on-soft aria-selected:font-semibold first-of-type:scroll-mt-10 relative flex min-h-(--control-h) w-full scroll-my-1 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-base outline-hidden select-none pointer-coarse:min-h-[max(var(--control-h),var(--tap-min))] data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
    );
  }
}
