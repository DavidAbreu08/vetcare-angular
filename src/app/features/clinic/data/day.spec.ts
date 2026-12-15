import { Reservation, ReservationStatus } from '../../../shared/reservation';
import { arrangeDay, canConfirm, dayOrToday, dayRange, lateMinutes, shiftDay } from './day';

const at = (id: string, start: string, status: ReservationStatus, end = start): Reservation => ({
  id,
  animalId: 'a',
  service: null,
  startAt: `2026-12-15T${start}:00Z`,
  endAt: `2026-12-15T${end}:00Z`,
  status,
  reason: null,
  createdAt: '2026-12-01T10:00:00Z',
  confirmedAt: null,
  cancelledAt: null,
});
const time = (value: string) => new Date(`2026-12-15T${value}:00Z`);

describe('clinic day', () => {
  it('accepts only real dates from the URL', () => {
    const now = time('10:00');
    expect(dayOrToday('2026-12-20', now)).toBe('2026-12-20');
    for (const bad of [undefined, '', 'x', '2026-02-30', '2026-12-20T10:00']) {
      expect(dayOrToday(bad, now)).toBe('2026-12-15');
    }
  });

  it('covers the whole clinic day, also when the clock changes', () => {
    expect(dayRange('2026-07-01')).toEqual({ from: '2026-06-30T23:00:00.000Z', to: '2026-07-01T23:00:00.000Z' });
    // 25 October 2026 has 25 hours in Lisbon.
    expect(dayRange('2026-10-25')).toEqual({ from: '2026-10-24T23:00:00.000Z', to: '2026-10-26T00:00:00.000Z' });
    expect(shiftDay('2026-10-25', 1)).toBe('2026-10-26');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('keeps the appointment in progress as the current one and sets cancelled ones apart', () => {
    const day = arrangeDay(
      [
        at('later', '15:00', 'CONFIRMED', '15:30'),
        at('now', '10:00', 'CONFIRMED', '10:30'),
        at('pending', '10:10', 'PENDING', '10:20'),
        at('done', '09:00', 'COMPLETED', '09:30'),
        at('cancelled', '11:00', 'CANCELLED', '11:30'),
        at('missed', '08:00', 'NO_SHOW', '08:30'),
      ],
      time('10:15'),
    );
    expect(day.agenda.map((r) => r.id)).toEqual(['done', 'now', 'pending', 'later']);
    expect(day.off.map((r) => r.id)).toEqual(['missed', 'cancelled']);
    expect(day.next?.id).toBe('now');
    expect(day.count).toEqual({ confirmed: 2, pending: 1, completed: 1 });
  });

  it('counts as late only confirmed appointments, from 15 minutes on', () => {
    expect(lateMinutes(at('r', '10:00', 'CONFIRMED'), time('10:14'))).toBeNull();
    expect(lateMinutes(at('r', '10:00', 'CONFIRMED'), time('10:15'))).toBe(15);
    expect(lateMinutes(at('r', '10:00', 'COMPLETED'), time('11:00'))).toBeNull();
  });

  it('confirms only pending appointments still to come', () => {
    expect(canConfirm(at('r', '10:00', 'PENDING'), time('09:59'))).toBe(true);
    expect(canConfirm(at('r', '10:00', 'PENDING'), time('10:01'))).toBe(false);
    expect(canConfirm(at('r', '10:00', 'CONFIRMED'), time('09:00'))).toBe(false);
  });
});
