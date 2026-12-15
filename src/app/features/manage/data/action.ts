import { inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n } from '../../../core/i18n/i18n';

/** A write started by the person: one at a time, with its failure ready to show. */
export function injectAction() {
  const i18n = inject(I18n);
  const busy = signal(false);
  const failure = signal<string | null>(null);
  return {
    busy: busy.asReadonly(),
    failure: failure.asReadonly(),
    clear: () => failure.set(null),
    /** Resolves to whether it worked. `conflict` is the message for a 409, which each screen explains its own way. */
    async run(write: Observable<void>, conflict: string): Promise<boolean> {
      if (busy()) return false;
      busy.set(true);
      failure.set(null);
      try {
        await firstValueFrom(write);
        return true;
      } catch (error: unknown) {
        const apiError = toApiError(error);
        if (apiError.status === 409) failure.set(conflict);
        else if (apiError.status === 400 && apiError.friendlyMessage) {
          failure.set(i18n.t('manage.rejected', { message: apiError.friendlyMessage }));
        } else failure.set(genericErrorMessage(apiError, i18n));
        return false;
      } finally {
        busy.set(false);
      }
    },
  };
}
