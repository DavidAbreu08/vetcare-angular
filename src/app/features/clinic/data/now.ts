import { DestroyRef, Signal, inject, signal } from '@angular/core';

/** The current time, refreshed often enough for a clock that shows minutes. */
export function injectNow(): Signal<Date> {
  const now = signal(new Date());
  const timer = setInterval(() => now.set(new Date()), 10_000);
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
  return now.asReadonly();
}
