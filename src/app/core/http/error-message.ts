import { I18n } from '../i18n/i18n';
import { ApiError, InvalidResponseError } from './api-error';
import { waitText } from './wait-text';

/** Message for failures every screen treats the same way. Screens handle their own specific cases first. */
export function genericErrorMessage(error: ApiError, i18n: I18n): string {
  if (error instanceof InvalidResponseError) return i18n.t('errors.invalidResponse');
  if (error.isNetworkError) return i18n.t('errors.network');
  if (error.isRateLimited) {
    return error.retryAfterSeconds
      ? i18n.t('errors.rateLimited', { wait: waitText(error.retryAfterSeconds, i18n) })
      : i18n.t('errors.rateLimitedNoTime');
  }
  if (error.status === 403) return i18n.t('errors.forbidden');
  if (error.isServerError) return i18n.t('errors.server');
  return i18n.t('errors.unexpected');
}
