import { EventInput } from '@fullcalendar/core';
import { Reservation } from '../../../features/reservations/models/reservation.model';
export function reservationToEvent(reservation: Reservation): EventInput | null {
  if (Number.isNaN(Date.parse(reservation.start)) || Number.isNaN(Date.parse(reservation.end))) return null;
  const color = reservation.status === 'confirmed' ? '#28a745' : reservation.status === 'pending' ? '#ffc107' : reservation.status === 'cancelled' ? '#dc3545' : '#007bff';
  return {id: reservation.id, title: [reservation.reason,reservation.animal?.name].filter(Boolean).join(' - '), start: reservation.start, end: reservation.end,
    extendedProps: {client: reservation.client?.name ?? '', employee: reservation.employee?.name ?? '', status: reservation.status, rescheduleNote: reservation.rescheduleNote, animal: reservation.animal?.name ?? '', reason: reservation.reason},
    backgroundColor: color, borderColor: color, classNames: ['custom-event']};
}
