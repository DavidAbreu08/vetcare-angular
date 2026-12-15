import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The VetCare paw. Decorative: put the name next to it. */
@Component({
  selector: 'vc-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex text-brand-strong dark:text-brand', 'aria-hidden': 'true' },
  template: `
    <svg width="28" height="28" viewBox="0 0 24 24">
      <rect width="24" height="24" rx="7" fill="currentColor" />
      <g fill="var(--on-brand-strong)">
        <circle cx="7.5" cy="9" r="1.7" /><circle cx="11" cy="6.6" r="1.7" /><circle cx="14.8" cy="7.2" r="1.7" />
        <path d="M8.2 16.2c0-2.6 1.9-4.6 4.1-4.6s3.9 2 3.9 4.3c0 1.5-1.2 2.3-2.5 2.3-.8 0-1.1-.4-1.6-.4s-.9.4-1.7.4c-1.2 0-2.2-.8-2.2-2z" />
      </g>
      <circle cx="18" cy="11" r="1.7" fill="var(--accent)" />
    </svg>
  `,
})
export class BrandMark {}
