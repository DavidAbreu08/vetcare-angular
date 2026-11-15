import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ErrorHandler } from '../interfaces/error.interface';
export function apiErrorMessage(
  error: unknown,
  fallback = 'Não foi possível concluir a operação. Tente novamente.',
): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'Não foi possível contactar o servidor.';
  if (error.status === 401)
    return 'A sessão terminou. Inicie sessão novamente.';
  if (error.status === 403) return 'Não tem permissão para esta operação.';
  const body: unknown = error.error;
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;
    if (Array.isArray(message))
      return message.filter((value) => typeof value === 'string').join(' ');
    if (typeof message === 'string') return message;
  }
  return fallback;
}
@Injectable({ providedIn: 'root' })
export class ErrorService {
  readonly errors: ErrorHandler[] = [];
  handleError(error?: HttpErrorResponse): void {
    if (error) this.errors.push({ error: apiErrorMessage(error) });
  }
}
