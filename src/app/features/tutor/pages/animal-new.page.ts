import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSpinner } from '@ui/spinner';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../core/auth/session.store';
import { toApiError } from '../../../core/http/api-error';
import { genericErrorMessage } from '../../../core/http/error-message';
import { I18n, injectT } from '../../../core/i18n/i18n';
import { revealErrors } from '../../auth/ui/form-utils';
import { clinicToday } from '../../../shared/clinic-time';
import { TutorApi } from '../data/tutor-api';
import { loaded } from '../../../shared/loaded';
import { BackLink } from '../../../shared/back-link';
import { LoadState } from '../../../shared/load-state';

const notBlank = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };
const notFuture = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value && control.value > clinicToday() ? { future: true } : null;

@Component({
  selector: 'vc-tutor-animal-new',
  imports: [ReactiveFormsModule, HlmAlertImports, HlmButton, HlmFieldImports, HlmInput, HlmSpinner, BackLink, LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vc-back-link to="/tutor/animais" [label]="t('tutor.animal.title')" />
    <h1 class="mb-4 font-display text-title">{{ t('tutor.animal.newTitle') }}</h1>

    @if (species.data(); as options) {
      @if (options.length) {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid max-w-md gap-5" [attr.aria-busy]="busy()">
          <div hlmField>
            <label hlmFieldLabel for="animal-name">{{ t('tutor.animal.name') }}</label>
            <input hlmInput id="animal-name" formControlName="name" autocomplete="off" required />
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-species">{{ t('tutor.animal.species') }}</label>
            <select hlmInput id="animal-species" formControlName="speciesId" required (change)="form.controls.breedId.setValue('')">
              <option value="">{{ t('tutor.animal.choose') }}</option>
              @for (item of options; track item.id) {
                <option [value]="item.id">{{ item.name }}</option>
              }
            </select>
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          @if (breeds.data()?.length) {
            <div hlmField>
              <label hlmFieldLabel for="animal-breed">{{ t('tutor.animal.breed') }}</label>
              <select hlmInput id="animal-breed" formControlName="breedId" aria-describedby="animal-breed-hint">
                <option value="">{{ t('tutor.animal.unknown') }}</option>
                @for (item of breeds.data(); track item.id) {
                  <option [value]="item.id">{{ item.name }}</option>
                }
              </select>
              <p id="animal-breed-hint" class="text-small text-ink-muted">{{ t('tutor.animal.breedHint') }}</p>
            </div>
          }

          <div hlmField>
            <label hlmFieldLabel for="animal-sex">{{ t('tutor.animal.sex') }}</label>
            <select hlmInput id="animal-sex" formControlName="sex" required>
              <option value="">{{ t('tutor.animal.choose') }}</option>
              <option value="Macho">{{ t('tutor.animal.male') }}</option>
              <option value="Fêmea">{{ t('tutor.animal.female') }}</option>
            </select>
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-color">{{ t('tutor.animal.color') }}</label>
            <input hlmInput id="animal-color" formControlName="color" autocomplete="off" required />
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-birth">{{ t('tutor.animal.birthDate') }}</label>
            <input hlmInput id="animal-birth" type="date" formControlName="birthDate" [max]="today" aria-describedby="animal-birth-hint" />
            <p id="animal-birth-hint" class="text-small text-ink-muted">{{ t('tutor.animal.birthHint') }}</p>
            <hlm-field-error validator="future">{{ t('tutor.animal.future') }}</hlm-field-error>
          </div>

          @if (failure(); as message) {
            <div hlmAlert variant="destructive" aria-live="assertive">
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }
          <button hlmBtn size="block" type="submit" [disabled]="busy()">
            @if (busy()) {
              <hlm-spinner [aria-label]="t('tutor.animal.saving')" />{{ t('tutor.animal.saving') }}
            } @else {
              {{ t('tutor.animal.save') }}
            }
          </button>
        </form>
      } @else {
        <p class="rounded-lg bg-accent-soft p-4 text-on-accent-soft">{{ t('tutor.animal.noSpecies') }}</p>
      }
    } @else {
      <vc-load-state [error]="species.error()" (retry)="species.reload()" />
    }
  `,
})
export class AnimalNewPage {
  protected readonly t = injectT();
  private readonly i18n = inject(I18n);
  private readonly api = inject(TutorApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly today = clinicToday();

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank]],
    speciesId: ['', [Validators.required]],
    breedId: [''],
    sex: ['', [Validators.required]],
    color: ['', [notBlank]],
    birthDate: ['', [notFuture]],
  });
  private readonly speciesId = toSignal(this.form.controls.speciesId.valueChanges, { initialValue: '' });

  protected readonly species = loaded(rxResource({ stream: () => this.api.species() }));
  /** Breed is optional: while it loads, or if it fails, the field is simply not offered. */
  protected readonly breeds = loaded(
    rxResource({ params: () => this.speciesId() || undefined, stream: ({ params }) => this.api.breeds(params) }),
  );

  protected readonly busy = signal(false);
  private readonly error = signal<unknown>(null);
  protected readonly failure = computed(() => (this.error() ? genericErrorMessage(toApiError(this.error()), this.i18n) : null));

  protected async submit(): Promise<void> {
    const ownerId = this.session.user()?.id;
    if (this.busy() || !ownerId) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    const { name, color, breedId, birthDate, ...rest } = this.form.getRawValue();
    try {
      const animal = await firstValueFrom(
        this.api.createAnimal({
          ...rest,
          name: name.trim(),
          color: color.trim(),
          breedId: breedId || null,
          birthDate: birthDate || null,
          ownerId,
        }),
      );
      await this.router.navigate(['/tutor/animais', animal.id], { queryParams: { novo: 1 }, replaceUrl: true });
    } catch (error: unknown) {
      this.error.set(error);
    } finally {
      this.busy.set(false);
    }
  }
}
