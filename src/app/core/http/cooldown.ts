import { DestroyRef, inject, signal } from '@angular/core';

/** Seconds left before a rate-limited action may be tried again (from Retry-After). 0 when free. */
export function createCooldown() {
  const remaining = signal(0);
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  };
  inject(DestroyRef).onDestroy(stop);
  return {
    remaining: remaining.asReadonly(),
    start(seconds: number | null) {
      stop();
      const total = Math.min(Math.max(Math.ceil(seconds ?? 0), 0), 3600);
      remaining.set(total);
      if (total === 0) return;
      const endsAt = Date.now() + total * 1000;
      timer = setInterval(() => {
        const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
        remaining.set(left);
        if (left === 0) stop();
      }, 250);
    },
  };
}
