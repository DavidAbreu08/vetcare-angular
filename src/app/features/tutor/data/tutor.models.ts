import { CatalogItem, isRaw, label, text, toCatalogItem } from '../../../shared/read';

/** Types from the published OpenAPI schemas (Create*Dto). */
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

export interface ServiceItem extends CatalogItem {
  durationMinutes: number | null;
  description: string | null;
}

export interface ClinicHours {
  /** Open weekdays, 1 = Monday. */
  days: number[];
}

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
