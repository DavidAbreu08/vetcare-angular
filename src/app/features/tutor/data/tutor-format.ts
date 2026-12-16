import { Injectable } from '@angular/core';
import { ClinicFormat } from '../../../shared/clinic-format';
import { ageOf } from './schedule';
import { Animal } from './tutor.models';

/** Ages and labels of the portal, on top of the shared dates. */
@Injectable({ providedIn: 'root' })
export class TutorFormat extends ClinicFormat {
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

  /** "12,1 kg" */
  quantity(value: number, unit: string, signed = false): string {
    const number = new Intl.NumberFormat(this.i18n.locale(), {
      maximumFractionDigits: 3,
      signDisplay: signed ? 'exceptZero' : 'auto',
    }).format(value);
    return `${number} ${unit}`;
  }

  /** "5 nov 2026" */
  shortDate(iso: string): string {
    return this.format(new Date(iso), { day: 'numeric', month: 'short', year: 'numeric' });
  }

  /** The API stores sex as free text; the values this app writes are translated, others are shown as they are. */
  sex(value: string | null): string | null {
    if (value === 'Macho') return this.i18n.t('tutor.animal.male');
    if (value === 'Fêmea') return this.i18n.t('tutor.animal.female');
    return value;
  }

  summary(animal: Animal): string {
    return [animal.species.name, animal.breed, this.age(animal.birthDate)].filter(Boolean).join(' · ');
  }
}
