import { partitionAppointments } from './appointment-presenter';
import { Reservation } from '../../../features/reservations/models/reservation.model';
describe('appointment presentation', () => {
  it('keeps future cancelled and completed appointments in history', () => {
    const data = ['pending','confirmed','rescheduled','cancelled','completed'].map((status, i) => ({ id: String(i), date: '2030-01-07', end: '2030-01-07T12:00:00Z', status }) as Reservation);
    const result = partitionAppointments(data, new Date('2030-01-01T00:00:00Z'));
    expect(result.active.map(r => r.status)).toEqual(['pending','confirmed','rescheduled']);
    expect(result.history.map(r => r.status)).toEqual(['cancelled','completed']);
    expect(data.length).toBe(5);
  });
  it('places an appointment ending now in history and accepts missing optional fields', () => {
    const end = '2030-01-07T12:00:00Z';
    const result = partitionAppointments([{ id: 'a', date: '2030-01-07', end, status: 'confirmed' } as Reservation], new Date(end));
    expect(result.active.length).toBe(0);
    expect(result.history[0].animalName).toBe('');
    expect(result.history[0].reason).toBe('');
  });
});
