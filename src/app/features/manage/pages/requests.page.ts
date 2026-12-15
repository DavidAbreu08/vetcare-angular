import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { ManageApi } from '../data/manage-api';
import { ActionNotice, EmptyState } from '../ui/notices';
import { RequestItem } from '../ui/request-item';

@Component({
  selector: 'vc-manage-requests',
  imports: [LoadState, ActionNotice, EmptyState, RequestItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="font-display text-title">{{ t('manage.requests.title') }}</h1>
    <p class="mb-4 max-w-[60ch] text-ink-muted">{{ t('manage.requests.intro') }}</p>
    <vc-action-notice class="mb-3" [failure]="failure()" [success]="success()" />
    @if (requests.data(); as list) {
      @if (list.length) {
        <ul class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          @for (reservation of list; track reservation.id) {
            <li><vc-request-item [reservation]="reservation" (settled)="settle($event)" /></li>
          }
        </ul>
      } @else {
        <vc-empty-state [heading]="t('manage.requests.emptyTitle')" [text]="t('manage.requests.emptyText')" />
      }
    } @else {
      <vc-load-state [error]="requests.error()" (retry)="requests.reload()" />
    }
  `,
})
export class RequestsPage {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  protected readonly failure = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly requests = loaded(
    rxResource({
      stream: () =>
        this.api
          .pendingReservations(new Date().toISOString())
          .pipe(map((list) => [...list].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)))),
    }),
  );

  protected settle(result: { failure: string | null; animal: string }): void {
    this.failure.set(result.failure);
    this.success.set(result.failure ? null : this.t('manage.requests.done', { animal: result.animal }));
    this.requests.reload();
  }
}
