import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'vc-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid justify-items-center gap-2 rounded-lg border border-line bg-surface px-4 py-12 text-center' },
  template: `
    <h2 class="font-display text-heading">{{ heading() }}</h2>
    <p class="max-w-[42ch] text-ink-muted">{{ text() }}</p>
  `,
})
export class EmptyState {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
}

/** Result of an action. The live regions always exist, so screen readers announce what appears in them. */
@Component({
  selector: 'vc-action-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div role="alert">
      @if (failure(); as message) {
        <p class="rounded-lg bg-danger-soft p-3 break-words">{{ message }}</p>
      }
    </div>
    <div role="status">
      @if (!failure() && success()) {
        <p class="rounded-lg bg-status-done-bg p-3 break-words">{{ success() }}</p>
      }
    </div>
  `,
})
export class ActionNotice {
  readonly failure = input<string | null>(null);
  readonly success = input<string | null>(null);
}
