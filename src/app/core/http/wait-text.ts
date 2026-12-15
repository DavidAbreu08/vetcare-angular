import { I18n } from '../i18n/i18n';

/** Above this, seconds stop being useful: the API can ask for waits of up to one hour. */
const SECONDS_UP_TO = 90;

/** "45 s" for short waits, "12 min" (rounded up, so it never promises too little) for long ones. */
export function waitText(seconds: number, i18n: I18n): string {
  return seconds <= SECONDS_UP_TO
    ? i18n.t('common.waitSeconds', { seconds })
    : i18n.t('common.waitMinutes', { minutes: Math.ceil(seconds / 60) });
}
