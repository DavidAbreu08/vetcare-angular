import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft } from '@ng-icons/lucide';

@Component({
  selector: 'vc-back-link',
  imports: [RouterLink, NgIcon],
  providers: [provideIcons({ lucideChevronLeft })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <a [routerLink]="to()" [queryParams]="queryParams()" class="mb-2 inline-flex min-h-tap-min items-center gap-1 text-label font-bold text-brand-on-soft hover:underline">
      <ng-icon name="lucideChevronLeft" size="18" aria-hidden="true" />{{ label() }}
    </a>
  `,
})
export class BackLink {
  readonly to = input.required<string>();
  readonly label = input.required<string>();
  readonly queryParams = input<Params>();
}
