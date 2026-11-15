import { Reservation } from '../../../features/reservations/models/reservation.model';
export interface AppointmentItem { id: string; date: string; animalName: string; reason: string; status: string; }
export function isActiveAppointment(reservation: Reservation, now = new Date()): boolean {
  return new Date(reservation.end) > now && reservation.status !== 'cancelled' && reservation.status !== 'completed';
}
export function partitionAppointments(reservations: Reservation[], now = new Date()) {
  const active: AppointmentItem[] = [];
  const history: AppointmentItem[] = [];
  for (const reservation of reservations) {
    const item: AppointmentItem = { id: reservation.id, date: reservation.date, animalName: reservation.animal?.name ?? '', reason: reservation.reason ?? '', status: reservation.status };
    (isActiveAppointment(reservation, now) ? active : history).push(item);
  }
  return { active, history };
}
