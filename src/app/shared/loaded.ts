import { Signal, computed } from '@angular/core';

/**
 * Data of one screen. It lives and dies with the component and is keyed by the signed-in user, so nothing
 * survives a sign-out or leaks to the next person. `data()` is null while loading or after a failure.
 */
export interface Loaded<T> {
  data: Signal<T | null>;
  error: Signal<unknown>;
  reload(): void;
}

interface ResourceLike<T> {
  hasValue(): boolean;
  value: Signal<T | undefined>;
  error: Signal<unknown>;
  reload(): boolean;
}

export function loaded<T>(resource: ResourceLike<T>): Loaded<T> {
  return {
    // Reading value() of a failed resource throws, hence the guard.
    data: computed(() => (resource.hasValue() ? (resource.value() ?? null) : null)),
    error: computed(() => resource.error()),
    reload: () => void resource.reload(),
  };
}
