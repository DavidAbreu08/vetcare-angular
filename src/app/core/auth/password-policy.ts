import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { AuthApi } from './auth-api';
import { PasswordPolicy } from './auth.models';

/** Same values the backend publishes today; used only until (or if) GET /auth/password-policy fails. */
export const FALLBACK_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 12,
  maxLength: 72,
  maxBytes: 72,
  requireLowercase: true,
  requireUppercase: true,
  requireDigit: true,
  requireSymbol: false,
};

export type PasswordRule = 'minLength' | 'maxLength' | 'maxBytes' | 'lowercase' | 'uppercase' | 'digit' | 'symbol';

export interface PasswordRuleResult {
  rule: PasswordRule;
  met: boolean;
}

const encoder = new TextEncoder();

/** Evaluates every rule the policy enables, in display order. Letters are Unicode-aware, as on the server. */
export function evaluatePassword(value: string, policy: PasswordPolicy): PasswordRuleResult[] {
  const length = [...value].length;
  const results: PasswordRuleResult[] = [{ rule: 'minLength', met: length >= policy.minLength }];
  if (policy.requireLowercase) results.push({ rule: 'lowercase', met: /\p{Ll}/u.test(value) });
  if (policy.requireUppercase) results.push({ rule: 'uppercase', met: /\p{Lu}/u.test(value) });
  if (policy.requireDigit) results.push({ rule: 'digit', met: /[0-9]/.test(value) });
  if (policy.requireSymbol) results.push({ rule: 'symbol', met: /[^\p{L}\p{N}\s]/u.test(value) });
  // Upper limits are shown only when broken, so the checklist stays short.
  if (length > policy.maxLength) results.push({ rule: 'maxLength', met: false });
  else if (encoder.encode(value).length > policy.maxBytes) results.push({ rule: 'maxBytes', met: false });
  return results;
}

/** Form validator for a new password. Error: `{ passwordPolicy: PasswordRule[] }` with the unmet rules. */
export function passwordPolicyValidator(policy: () => PasswordPolicy): ValidatorFn {
  return (control: AbstractControl<string | null>): ValidationErrors | null => {
    const value = control.value ?? '';
    if (value === '') return null; // `required` reports empty values.
    const failed = evaluatePassword(value, policy())
      .filter((r) => !r.met)
      .map((r) => r.rule);
    return failed.length ? { passwordPolicy: failed } : null;
  };
}

/** Loads the server's password policy once per app; falls back to the published values if it cannot. */
@Injectable({ providedIn: 'root' })
export class PasswordPolicyService {
  private readonly api = inject(AuthApi);
  readonly policy = signal<PasswordPolicy>(FALLBACK_PASSWORD_POLICY);
  readonly usingFallback = signal(false);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private loading: Promise<void> | null = null;

  /** Browser only: pre-rendered pages show the fallback rules until the browser loads the real ones. */
  load(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    this.loading ??= new Promise<void>((resolve) => {
      this.api.passwordPolicy().subscribe({
        next: (policy) => {
          if (isValidPolicy(policy)) this.policy.set(policy);
          else this.usingFallback.set(true);
          resolve();
        },
        error: () => {
          this.usingFallback.set(true);
          this.loading = null; // allow a later retry
          resolve();
        },
      });
    });
    return this.loading;
  }
}

function isValidPolicy(p: unknown): p is PasswordPolicy {
  if (!p || typeof p !== 'object') return false;
  const v = p as Record<string, unknown>;
  return (
    ['minLength', 'maxLength', 'maxBytes'].every((k) => typeof v[k] === 'number' && (v[k] as number) > 0) &&
    ['requireLowercase', 'requireUppercase', 'requireDigit', 'requireSymbol'].every((k) => typeof v[k] === 'boolean')
  );
}
