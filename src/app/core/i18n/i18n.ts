import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { en } from './messages.en';
import { pt } from './messages.pt';

export type Lang = 'pt' | 'en';
export const LANGS: readonly Lang[] = ['pt', 'en'];

/** The Portuguese dictionary is the source; every other language must have exactly the same keys. */
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Messages = Widen<typeof pt>;

type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;
export type MessageParams = Record<string, string | number>;

const DICTIONARIES: Record<Lang, Messages> = { pt, en };
const STORAGE_KEY = 'vetcare.lang';

function lookup(dictionary: Messages, key: string): string | undefined {
  let node: unknown = dictionary;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object') node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

/** Runtime language switching with type-checked keys. Templates call `t('auth.login.title')`. */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly lang = signal<Lang>(this.initialLang());
  readonly locale = computed(() => (this.lang() === 'pt' ? 'pt-PT' : 'en-GB'));

  constructor() {
    this.document.documentElement.lang = this.locale();
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    this.document.documentElement.lang = this.locale();
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Storage unavailable (private mode): the choice lasts for this page only.
      }
    }
  }

  t(key: MessageKey, params?: MessageParams): string {
    const text = lookup(DICTIONARIES[this.lang()], key) ?? lookup(pt, key) ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match)) : text;
  }

  private initialLang(): Lang {
    if (!this.isBrowser) return 'pt';
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'pt' || stored === 'en') return stored;
    } catch {
      // ignore
    }
    return navigator.language?.toLowerCase().startsWith('pt') !== false ? 'pt' : 'en';
  }
}

/** Shorthand for components: `protected readonly t = injectT();` then `{{ t('key') }}` in the template. */
export function injectT(): I18n['t'] {
  const i18n = inject(I18n);
  return (key, params) => i18n.t(key, params);
}
