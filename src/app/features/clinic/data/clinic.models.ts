import { Reservation } from '../../../shared/reservation';

/** ReservationResponseDto as the assigned professional sees it: with the client's contacts. */
export interface ClinicReservation extends Reservation {
  employeeId: string | null;
  notes: string | null;
  client?: { name?: string; email?: string | null; phone?: string | null } | null;
}
