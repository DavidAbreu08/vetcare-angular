/** Types from the published OpenAPI schemas (ReservationResponseDto, AvailabilityResponseDto, Create*Dto). */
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

export interface CreateReservation {
  animalId: string;
  serviceId: string;
  startAt: string;
  reason: string | null;
}

export interface CreateAnimal {
  name: string;
  speciesId: string;
  breedId: string | null;
  sex: string;
  color: string;
  birthDate: string | null;
  ownerId: string;
}

/**
 * The contract does not publish response schemas for animals, catalogs and clinic hours (only a generic
 * envelope), so these are read defensively by the mappers below. Replace them when the schemas exist.
 */
export interface Animal {
  id: string;
  name: string;
  species: string | null;
  breed: string | null;
  sex: string | null;
  color: string | null;
  /** YYYY-MM-DD */
  birthDate: string | null;
  microchip: string | null;
}

export interface CatalogItem {
  id: string;
  name: string;
}

export interface ServiceItem extends CatalogItem {
  durationMinutes: number | null;
  description: string | null;
}

export interface ClinicHours {
  /** Open weekdays, 1 = Monday. */
  days: number[];
}

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null;
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
const label = (value: unknown): string | null => (isRaw(value) ? text(value['name']) : text(value));

export function toAnimal(raw: unknown): Animal | null {
  if (!isRaw(raw)) return null;
  const id = text(raw['id']);
  const name = text(raw['name']);
  if (!id || !name) return null;
  return {
    id,
    name,
    species: label(raw['species']) ?? label(raw['type']),
    breed: label(raw['breed']),
    sex: text(raw['sex']) ?? text(raw['gender']),
    color: text(raw['color']),
    birthDate: text(raw['birthDate'])?.slice(0, 10) ?? null,
    microchip: text(raw['microchipNumber']),
  };
}

export function toCatalogItem(raw: unknown): CatalogItem | null {
  const id = isRaw(raw) ? text(raw['id']) : null;
  const name = isRaw(raw) ? text(raw['name']) : null;
  return id && name ? { id, name } : null;
}

export function toServiceItem(raw: unknown): ServiceItem | null {
  const item = toCatalogItem(raw);
  if (!item || !isRaw(raw)) return null;
  const duration = raw['durationMinutes'];
  return {
    ...item,
    durationMinutes: typeof duration === 'number' ? duration : null,
    description: text(raw['description']),
  };
}

/** Maps a list and drops entries that cannot be shown. A result that is not a list is a contract error. */
export function mapList<T>(raw: unknown, map: (item: unknown) => T | null): T[] {
  if (!Array.isArray(raw)) throw new Error('Expected a list');
  return raw.map(map).filter((item): item is T => item !== null);
}
