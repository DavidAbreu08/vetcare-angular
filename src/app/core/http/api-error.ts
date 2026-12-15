import { HttpErrorResponse } from '@angular/common/http';

/** Global error categories of the VetCare API (`errorMetadata`). */
export type ErrorMetadata =
  | 'NOT_FOUND'
  | 'INVALID_VALUE'
  | 'ALREADY_EXISTS'
  | 'IN_USE'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'SERVICE_UNAVAILABLE'
  | 'TOO_MANY_REQUESTS'
  | 'HTTP_ERROR'
  | 'INTERNAL_ERROR';

/** What the rest of the app sees for any failed API call. Never exposes the raw HttpErrorResponse. */
export class ApiError extends Error {
  constructor(
    /** HTTP status; 0 when the request never reached the server (offline, DNS, CORS, aborted). */
    readonly status: number,
    readonly errorMetadata: ErrorMetadata | null,
    /** The server's public message, in English. Shown only when no translated message applies. */
    readonly friendlyMessage: string | null,
    /** Seconds from the Retry-After header of a 429, when present. */
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(friendlyMessage ?? `HTTP ${status}`);
    this.name = 'ApiError';
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
  get isServerError(): boolean {
    return this.status >= 500;
  }
  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

/** The server answered, but not in a shape the app can read. Not a connection problem, so it must not be shown as one. */
export class InvalidResponseError extends ApiError {
  constructor(detail: string) {
    super(0, null, detail);
    this.name = 'InvalidResponseError';
  }

  override get isNetworkError(): boolean {
    return false;
  }
}

const ERROR_METADATA = new Set<string>([
  'NOT_FOUND',
  'INVALID_VALUE',
  'ALREADY_EXISTS',
  'IN_USE',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'CONFLICT',
  'VALIDATION_ERROR',
  'SERVICE_UNAVAILABLE',
  'TOO_MANY_REQUESTS',
  'HTTP_ERROR',
  'INTERNAL_ERROR',
]);

/** Parses Retry-After as delta-seconds or an HTTP date. Returns null when absent or invalid. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) return null;
  return Math.max(0, Math.ceil((date - now) / 1000));
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) return new ApiError(0, null, null);
  const body: unknown = error.error;
  let metadata: ErrorMetadata | null = null;
  let message: string | null = null;
  if (body && typeof body === 'object') {
    const candidate = body as { errorMetadata?: unknown; friendlyMessage?: unknown };
    if (typeof candidate.errorMetadata === 'string' && ERROR_METADATA.has(candidate.errorMetadata)) {
      metadata = candidate.errorMetadata as ErrorMetadata;
    }
    if (typeof candidate.friendlyMessage === 'string') message = candidate.friendlyMessage;
  }
  return new ApiError(error.status, metadata, message, parseRetryAfter(error.headers?.get('Retry-After') ?? null));
}
