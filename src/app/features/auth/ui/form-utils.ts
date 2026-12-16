import { ElementRef } from '@angular/core';
import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Stricter than Validators.email: needs a dot in the domain, no spaces, at most 255 characters. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function emailValidator(control: AbstractControl<string | null>): ValidationErrors | null {
  const value = (control.value ?? '').trim();
  if (value === '') return null;
  return EMAIL_PATTERN.test(value) && value.length <= 255 ? null : { email: true };
}

/** Group validator: `confirm` must equal `password`. The error is set on the confirm control. */
export function matchValidator(password: string, confirm: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(password);
    const b = group.get(confirm);
    if (!a || !b) return null;
    const mismatch = !!b.value && a.value !== b.value;
    const others = { ...(b.errors ?? {}) };
    delete others['mismatch'];
    b.setErrors(mismatch ? { ...others, mismatch: true } : Object.keys(others).length ? others : null);
    return null;
  };
}

/** Group validator: the new password must differ from the current one. Error on the new control. */
export function differentFromValidator(current: string, next: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(current);
    const b = group.get(next);
    if (!a || !b) return null;
    const same = !!b.value && a.value === b.value;
    const others = { ...(b.errors ?? {}) };
    delete others['sameAsOld'];
    b.setErrors(same ? { ...others, sameAsOld: true } : Object.keys(others).length ? others : null);
    return null;
  };
}

/** Marks every control touched and moves focus to the first invalid field, so keyboard and screen-reader users land on it. */
export function revealErrors(form: FormGroup, host: ElementRef<HTMLElement>): void {
  form.markAllAsTouched();
  queueMicrotask(() => {
    const first = host.nativeElement.querySelector<HTMLElement>('input.ng-invalid, select.ng-invalid, hlm-select.ng-invalid button, textarea.ng-invalid, [aria-invalid="true"]');
    first?.focus();
  });
}

export function normalizeEmail(value: string): string {
  return value.trim();
}
