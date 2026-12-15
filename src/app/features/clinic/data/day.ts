import { DateTime } from 'luxon';
import { CLINIC_TIME_ZONE, clinicToday } from '../../../shared/clinic-time';
import { Reservation } from '../../../shared/reservation';

/** A client this late may be registered as a no-show (prototype rule). */
export const LATE_AFTER_MINUTES = 15;

const parseDay = (date: string): DateTime => DateTime.fromFormat(date, 'yyyy-MM-dd', { zone: CLINIC_TIME_ZONE });

/** The day in the URL when it is a real date, otherwise today. */
export function dayOrToday(date: string | undefined, now = new Date()): string {
  return date && parseDay(date).isValid ? date : clinicToday(now);
}

export function shiftDay(date: string, days: number): string {
  return parseDay(date).plus({ days }).toFormat('yyyy-MM-dd');
}

/** The clinic day as instants, end excluded. It lasts 23 or 25 hours when the clock changes. */
export function dayRange(date: string): { from: string; to: string } {
  const start = parseDay(date);
  return { from: start.toJSDate().toISOString(), to: start.plus({ days: 1 }).toJSDate().toISOString() };
}

/**
 * Minutes a confirmed appointment is past its start, once that counts as late. Null otherwise.
 * The API does not record arrivals, so the client may already be in the room: show the time, never call them late.
 */
export function lateMinutes(reservation: Reservation, now: Date): number | null {
  if (reservation.status !== 'CONFIRMED') return null;
  const minutes = Math.floor((now.getTime() - Date.parse(reservation.startAt)) / 60_000);
  return minutes >= LATE_AFTER_MINUTES ? minutes : null;
}

export function canConfirm(reservation: Reservation, now: Date): boolean {
  return reservation.status === 'PENDING' && Date.parse(reservation.startAt) > now.getTime();
}

export function arrangeDay<T extends Reservation>(all: readonly T[], now: Date) {
  const sorted = [...all].sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  const agenda = sorted.filter((r) => r.status !== 'CANCELLED' && r.status !== 'NO_SHOW');
  return {
    agenda,
    /** Cancelled and missed: they free the time, so they stay out of the way. */
    off: sorted.filter((r) => !agenda.includes(r)),
    /** The confirmed appointment happening now, or the first one still to come. */
    next: agenda.find((r) => r.status === 'CONFIRMED' && Date.parse(r.endAt) > now.getTime()) ?? null,
    count: {
      confirmed: agenda.filter((r) => r.status === 'CONFIRMED').length,
      pending: agenda.filter((r) => r.status === 'PENDING').length,
      completed: agenda.filter((r) => r.status === 'COMPLETED').length,
    },
  };
}
