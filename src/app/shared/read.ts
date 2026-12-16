import { InvalidResponseError } from '../core/http/api-error';

/** Readers for responses whose schema the contract does not publish (employees, as of 0.1.0). Replace them when the schemas exist. */
export type Raw = Record<string, unknown>;
export const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null;
export const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
export const label = (value: unknown): string | null => (isRaw(value) ? text(value['name']) : text(value));

export interface CatalogItem {
  id: string;
  name: string;
}

/** Maps a list and drops entries that cannot be shown. A result that is not a list is a contract error. */
export function mapList<T>(raw: unknown, map: (item: unknown) => T | null): T[] {
  if (!Array.isArray(raw)) throw new InvalidResponseError('Expected a list');
  return raw.map(map).filter((item): item is T => item !== null);
}
