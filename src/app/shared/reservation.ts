/** From the published OpenAPI schema ReservationResponseDto: the fields every area shows. */
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

export interface Reservation {
  id: string;
  animalId: string;
  /** Null for reservations older than the services catalog. */
  service: { id: string; name: string; durationMinutes: number } | null;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  reason: string | null;
  createdAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
  employee?: { name?: string } | null;
  animal?: { name?: string } | null;
}

/** From AvailabilityResponseDto. */
export interface Availability {
  date: string;
  employees: { employeeId: string; name: string; slots: Slot[] }[];
}

export interface Slot {
  startAt: string;
  endAt: string;
  /** Clinic local time, HH:mm. */
  localStart: string;
}
