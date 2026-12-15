import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'vc-animal-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    class: 'grid size-10 flex-none place-items-center rounded-pill bg-brand-soft font-display text-[17px] font-black text-brand-on-soft',
  },
  template: `{{ initial() }}`,
})
export class AnimalAvatar {
  readonly name = input.required<string>();
  protected readonly initial = computed(() => [...this.name()][0]?.toUpperCase() ?? '');
}
