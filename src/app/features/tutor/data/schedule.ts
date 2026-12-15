import { DateTime } from 'luxon';
import { Availability, Reservation, Slot } from './tutor.models';

/** The API works in clinic time (availability dates are Europe/Lisbon), whatever the tutor's device says. */
export const CLINIC_TIME_ZONE = 'Europe/Lisbon';

export interface BookingDay {
  /** YYYY-MM-DD in clinic time. */
  date: string;
  open: boolean;
}

const clinicNow = (now: Date): DateTime => DateTime.fromJSDate(now, { zone: CLINIC_TIME_ZONE });

export function clinicToday(now = new Date()): string {
  return clinicNow(now).toFormat('yyyy-MM-dd');
}

export function bookingDays(openWeekdays: readonly number[], count: number, now = new Date()): BookingDay[] {
  const today = clinicNow(now).startOf('day');
  return Array.from({ length: count }, (_, offset) => {
    const day = today.plus({ days: offset });
    // Luxon: 1 = Monday … 7 = Sunday; Sunday may also be published as 0.
    return {
      date: day.toFormat('yyyy-MM-dd'),
      open: openWeekdays.includes(day.weekday) || (day.weekday === 7 && openWeekdays.includes(0)),
    };
  });
}

/** Free start times whoever the professional is: the clinic assigns one when it confirms. */
export function mergeSlots(availability: Availability): Slot[] {
  const byStart = new Map<string, Slot>();
  for (const employee of availability.employees) {
    for (const slot of employee.slots) if (!byStart.has(slot.startAt)) byStart.set(slot.startAt, slot);
  }
  return [...byStart.values()].sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export function isActive(reservation: Reservation, now = new Date()): boolean {
  return (
    (reservation.status === 'PENDING' || reservation.status === 'CONFIRMED') &&
    new Date(reservation.startAt) > now
  );
}

/** Active ones, soonest first; everything else, latest first. */
export function splitReservations(all: readonly Reservation[], now = new Date()) {
  const byStart = (a: Reservation, b: Reservation) => Date.parse(a.startAt) - Date.parse(b.startAt);
  return {
    upcoming: all.filter((r) => isActive(r, now)).sort(byStart),
    past: all.filter((r) => !isActive(r, now)).sort((a, b) => byStart(b, a)),
  };
}

/** Whole years, or months in the first year. Null for an invalid or future date. */
export function ageOf(birthDate: string | null, now = new Date()): { years: number } | { months: number } | null {
  if (!birthDate) return null;
  const born = DateTime.fromISO(birthDate, { zone: CLINIC_TIME_ZONE });
  if (!born.isValid || born > clinicNow(now)) return null;
  const { years, months } = clinicNow(now).diff(born, ['years', 'months', 'days']);
  return years >= 1 ? { years } : { months };
}
