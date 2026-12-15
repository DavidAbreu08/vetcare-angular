import { clinicToday } from '../../../shared/clinic-time';
import { Reservation, ReservationStatus } from '../../../shared/reservation';
import { ageOf, bookingDays, mergeSlots, splitReservations } from './schedule';
import { mapList } from '../../../shared/read';
import { toAnimal, toServiceItem } from './tutor.models';

const reservation = (id: string, startAt: string, status: ReservationStatus): Reservation => ({
  id,
  animalId: 'a',
  service: null,
  startAt,
  endAt: startAt,
  status,
  reason: null,
  createdAt: startAt,
  confirmedAt: null,
  cancelledAt: null,
});

describe('schedule', () => {
  it('uses the clinic calendar, not the device one', () => {
    // 23:30 UTC in summer is already the next day in Lisbon.
    expect(clinicToday(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  });

  it('marks closed weekdays, with Sunday published as 0 or 7', () => {
    const friday = new Date('2026-12-18T10:00:00Z');
    expect(bookingDays([1, 2, 3, 4, 5], 4, friday).map((d) => d.open)).toEqual([true, false, false, true]);
    expect(bookingDays([0], 3, friday)[2]).toEqual({ date: '2026-12-20', open: true });
    expect(bookingDays([7], 3, friday)[2]?.open).toBe(true);
  });

  it('does not skip or repeat a day when the clock changes', () => {
    const dates = bookingDays([1], 3, new Date('2026-10-24T12:00:00Z')).map((d) => d.date);
    expect(dates).toEqual(['2026-10-24', '2026-10-25', '2026-10-26']);
  });

  it('offers each start time once, in order', () => {
    const slot = (hour: string) => ({ startAt: `2026-12-17T${hour}:00Z`, endAt: '', localStart: hour });
    const merged = mergeSlots({
      date: '2026-12-17',
      employees: [
        { employeeId: '1', name: 'A', slots: [slot('11:00'), slot('09:00')] },
        { employeeId: '2', name: 'B', slots: [slot('09:00'), slot('10:00')] },
      ],
    });
    expect(merged.map((s) => s.localStart)).toEqual(['09:00', '10:00', '11:00']);
  });

  it('keeps only future pending or confirmed reservations as upcoming', () => {
    const { upcoming, past } = splitReservations(
      [
        reservation('later', '2026-12-20T10:00:00Z', 'PENDING'),
        reservation('cancelled', '2026-12-19T10:00:00Z', 'CANCELLED'),
        reservation('soon', '2026-12-17T10:00:00Z', 'CONFIRMED'),
        reservation('old', '2026-12-01T10:00:00Z', 'COMPLETED'),
        reservation('expired', '2026-12-10T10:00:00Z', 'PENDING'),
      ],
      new Date('2026-12-15T10:00:00Z'),
    );
    expect(upcoming.map((r) => r.id)).toEqual(['soon', 'later']);
    expect(past.map((r) => r.id)).toEqual(['cancelled', 'expired', 'old']);
  });

  it('computes ages and ignores unusable dates', () => {
    const now = new Date('2026-12-15T10:00:00Z');
    expect(ageOf('2022-03-14', now)).toEqual({ years: 4 });
    expect(ageOf('2026-10-01', now)).toEqual({ months: 2 });
    expect(ageOf('2027-01-01', now)).toBeNull();
    expect(ageOf('x', now)).toBeNull();
    expect(ageOf(null, now)).toBeNull();
  });
});

describe('mappers for operations without a published response schema', () => {
  it('reads species and breed as objects or as legacy labels', () => {
    const base = { id: '1', name: 'Bolinha', birthDate: '2022-03-14T00:00:00.000Z' };
    expect(toAnimal({ ...base, species: { name: 'Cão' }, breed: { name: 'Beagle' }, sex: 'Macho' })).toMatchObject({
      species: 'Cão',
      breed: 'Beagle',
      sex: 'Macho',
      birthDate: '2022-03-14',
    });
    expect(toAnimal({ ...base, type: 'Gato', breed: '', gender: 'Fêmea' })).toMatchObject({
      species: 'Gato',
      breed: null,
      sex: 'Fêmea',
    });
  });

  it('drops unusable items but refuses something that is not a list', () => {
    expect(mapList([{ id: '1' }, null, { id: '2', name: 'Mia' }], toAnimal).map((a) => a.id)).toEqual(['2']);
    expect(() => mapList({}, toAnimal)).toThrow();
    expect(toServiceItem({ id: '1', name: 'Vacinação', durationMinutes: '20' })?.durationMinutes).toBeNull();
  });
});
