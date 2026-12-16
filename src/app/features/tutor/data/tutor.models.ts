import { CatalogItem } from '../../../shared/read';

/** Types from the published OpenAPI schemas, contract 0.1.0: only the fields the portal uses. */
export interface CreateReservation {
  animalId: string;
  serviceId: string;
  startAt: string;
  reason: string | null;
}

/** What the tutor fills in. */
export interface AnimalInput {
  name: string;
  speciesId: string;
  breedId: string | null;
  sex: string;
  color: string;
  birthDate: string | null;
  microchipNumber: string | null;
  isNeutered: boolean | null;
}

/** From AnimalResponseDto. */
export interface Animal extends AnimalInput {
  id: string;
  species: CatalogItem;
  /** The NAME of the breed. */
  breed: string | null;
  /** False until the clinic approves the data. */
  isVerified: boolean;
  /** Active tutors, primary first. */
  tutors: AnimalTutor[];
}

export interface AnimalTutor {
  user: { id: string; name: string };
  isPrimary: boolean;
}

/** From MeasurementResponseDto. */
export interface Measurement {
  id: string;
  measurementType: { id: string; code: string; name: string; unit: string };
  value: number;
  /** Null for imported observations of unknown time. */
  measuredAt: string | null;
}

/** From ClinicalVisitResponseDto. The clinical notes never reach a tutor. */
export interface Visit {
  id: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'VOIDED';
  startedAt: string;
  description: string | null;
  employee: { name: string };
}

/** From ClinicServiceResponseDto. */
export interface ServiceItem extends CatalogItem {
  durationMinutes: number;
  description: string | null;
}

export interface ClinicHours {
  /** Open weekdays: 0 = Sunday … 6 = Saturday. */
  days: number[];
}

/** Only the fields that differ, so an old screen never overwrites what the clinic changed in the others. */
export function changedFields(animal: Animal, input: AnimalInput): Partial<AnimalInput> {
  const keys = Object.keys(input) as (keyof AnimalInput)[];
  return Object.fromEntries(keys.filter((key) => input[key] !== animal[key]).map((key) => [key, input[key]]));
}
