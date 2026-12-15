import { ApiError } from '../../../core/http/api-error';
import { CatalogItem, isRaw, label, text, toCatalogItem } from '../../../shared/read';

/** Fields of the Create/UpdateClinicServiceDto schemas. The response schema is not published. */
export interface ManagedService extends CatalogItem {
  description: string | null;
  durationMinutes: number | null;
  isActive: boolean;
}

export interface ServiceInput {
  name: string;
  description: string | null;
  durationMinutes: number;
}

export interface Employee {
  id: string;
  /** Null when the response does not carry the account in a shape we know. */
  name: string | null;
  email: string | null;
  isAvailableForBookings: boolean;
}

export interface EmployeeInput {
  name: string;
  email: string;
  phone: string | null;
}

export function toManagedService(raw: unknown): ManagedService | null {
  const item = toCatalogItem(raw);
  if (!item || !isRaw(raw)) return null;
  const duration = raw['durationMinutes'];
  return {
    ...item,
    description: text(raw['description']),
    durationMinutes: typeof duration === 'number' ? duration : null,
    isActive: raw['isActive'] !== false,
  };
}

/** The name and email belong to the account, which may come nested. */
export function toEmployee(raw: unknown): Employee | null {
  const id = isRaw(raw) ? text(raw['id']) : null;
  if (!id || !isRaw(raw)) return null;
  const user = isRaw(raw['user']) ? raw['user'] : {};
  return {
    id,
    name: label(user) ?? text(raw['name']),
    email: text(user['email']) ?? text(raw['email']),
    isAvailableForBookings: raw['isAvailableForBookings'] === true,
  };
}

/**
 * Ids of the services an employee provides, from a list of services or of links to services.
 * Saving replaces the whole list, so anything we cannot read is an error: guessing would remove qualifications.
 */
export function toQualifiedIds(raw: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) throw new ApiError(0, null, 'Invalid employee services');
  return raw.map((item: unknown) => {
    const nested = isRaw(item) && isRaw(item['service']) ? text(item['service']['id']) : null;
    const id = isRaw(item) ? (text(item['serviceId']) ?? nested ?? text(item['id'])) : null;
    if (!id || !known.has(id)) throw new ApiError(0, null, 'Invalid employee services');
    return id;
  });
}

/** The API needs an immutable code (letters, digits, underscores; starts with a letter, up to 64). People only see the name. */
export function serviceCode(name: string): string {
  const code = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (/^[A-Z]/.test(code) ? code : `S_${code}`).slice(0, 64).replace(/_+$/, '');
}
