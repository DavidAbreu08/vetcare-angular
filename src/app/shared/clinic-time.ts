import { DateTime } from 'luxon';

/** The API works in clinic time (availability dates are Europe/Lisbon), whatever the person's device says. */
export const CLINIC_TIME_ZONE = 'Europe/Lisbon';

export const clinicNow = (now: Date): DateTime => DateTime.fromJSDate(now, { zone: CLINIC_TIME_ZONE });

/** YYYY-MM-DD in clinic time. */
export function clinicToday(now = new Date()): string {
  return clinicNow(now).toFormat('yyyy-MM-dd');
}
