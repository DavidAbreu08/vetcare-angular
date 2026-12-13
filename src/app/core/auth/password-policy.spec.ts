import { FormControl } from '@angular/forms';
import { FALLBACK_PASSWORD_POLICY, evaluatePassword, passwordPolicyValidator } from './password-policy';

const failed = (value: string) =>
  evaluatePassword(value, FALLBACK_PASSWORD_POLICY)
    .filter((r) => !r.met)
    .map((r) => r.rule);

describe('evaluatePassword', () => {
  it('accepts a password that meets the policy', () => {
    expect(failed('Correct-Horse9')).toEqual([]);
  });
  it('reports each missing rule', () => {
    expect(failed('short1A')).toEqual(['minLength']);
    expect(failed('alllowercase12')).toEqual(['uppercase']);
    expect(failed('ALLUPPERCASE12')).toEqual(['lowercase']);
    expect(failed('NoDigitsHereAtAll')).toEqual(['digit']);
  });
  it('treats accented letters as letters, like the server', () => {
    expect(failed('ÁrvoreDeNatal1é')).toEqual([]);
  });
  it('rejects passwords over the character or bcrypt byte limit', () => {
    expect(failed('Aa1' + 'x'.repeat(70))).toEqual(['maxLength']);
    expect(failed('Aa1' + 'é'.repeat(40))).toEqual(['maxBytes']); // 43 characters, 83 bytes
  });
});

describe('passwordPolicyValidator', () => {
  it('leaves empty values to `required` and lists unmet rules', () => {
    const validate = passwordPolicyValidator(() => FALLBACK_PASSWORD_POLICY);
    expect(validate(new FormControl(''))).toBeNull();
    expect(validate(new FormControl('abc'))).toEqual({ passwordPolicy: ['minLength', 'uppercase', 'digit'] });
  });
});
