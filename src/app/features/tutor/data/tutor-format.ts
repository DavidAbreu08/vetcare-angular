import { Injectable, inject } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { CLINIC_TIME_ZONE, ageOf } from './schedule';
import { Animal } from './tutor.models';

/** Dates, ages and labels of the portal, in the current language and always in clinic time. */
@Injectable({ providedIn: 'root' })
export class TutorFormat {
  private readonly i18n = inject(I18n);

  private format(value: Date, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { timeZone: CLINIC_TIME_ZONE, ...options }).format(value);
  }

  /** "quinta-feira, 17 de dezembro" */
  longDate(iso: string): string {
    return this.format(new Date(iso), { weekday: 'long', day: 'numeric', month: 'long' });
  }

  time(iso: string): string {
    return this.format(new Date(iso), { hour: '2-digit', minute: '2-digit' });
  }

  dateTime(iso: string): string {
    return this.format(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  weekday(iso: string): string {
    return this.format(new Date(iso), { weekday: 'short' }).replace('.', '');
  }

  dayNumber(iso: string): string {
    return this.format(new Date(iso), { day: 'numeric' });
  }

  month(iso: string): string {
    return this.format(new Date(iso), { month: 'short' }).replace('.', '');
  }

  /** A calendar date (YYYY-MM-DD) as an instant that falls on that day in clinic time. */
  noon(date: string): string {
    return `${date}T12:00:00Z`;
  }

  birthDate(date: string): string {
    return this.format(new Date(this.noon(date)), { day: 'numeric', month: 'long', year: 'numeric' });
  }

  age(birthDate: string | null): string | null {
    const age = ageOf(birthDate);
    if (!age) return null;
    if ('years' in age) {
      return age.years === 1 ? this.i18n.t('tutor.age.year') : this.i18n.t('tutor.age.years', { count: age.years });
    }
    if (age.months === 0) return this.i18n.t('tutor.age.newborn');
    return age.months === 1 ? this.i18n.t('tutor.age.month') : this.i18n.t('tutor.age.months', { count: age.months });
  }

  /** The API stores sex as free text; the values this app writes are translated, others are shown as they are. */
  sex(value: string | null): string | null {
    if (value === 'Macho') return this.i18n.t('tutor.animal.male');
    if (value === 'Fêmea') return this.i18n.t('tutor.animal.female');
    return value;
  }

  summary(animal: Animal): string {
    return [animal.species, animal.breed, this.age(animal.birthDate)].filter(Boolean).join(' · ');
  }
}
