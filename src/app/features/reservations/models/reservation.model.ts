import { Animal } from '../../animals/models/animal.model';
import { User } from '../../users/models/user.model';
export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'rescheduled'
  | 'cancelled'
  | 'completed';
export interface Reservation {
  notificationStatus?: 'sent' | 'failed' | 'not_requested';
  id: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  start: string;
  end: string;
  reason?: string;
  status: ReservationStatus;
  rescheduleNote?: string;
  animal?: Animal;
  client?: User;
  employee?: User | null;
  createdAt?: string;
  updatedAt?: string;
}
export interface CreateReservationRequest {
  animalId: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  reason?: string;
  ownerId?: string;
  employeeId?: string;
}
export interface UpdateReservationRequest {
  status?: ReservationStatus;
  newDate?: string;
  newTimeStart?: string;
  newTimeEnd?: string;
  rescheduleNote?: string;
  employeeId?: string;
}
export interface ConfirmReservationRequest {
  status: ReservationStatus;
  employeeId?: string;
  confirmationNote?: string;
}
export interface ClinicHours {
  start: string;
  end: string;
  days?: number[];
  slotDurationMinutes?: number;
  bufferMinutes?: number;
  timeZone?: string;
}
