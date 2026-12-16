import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, output } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HlmAlertImports } from '@ui/alert';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { HlmSelectImports } from '@ui/select';
import { HlmSpinner } from '@ui/spinner';
import { injectT } from '../../../core/i18n/i18n';
import { clinicToday } from '../../../shared/clinic-time';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { revealErrors } from '../../auth/ui/form-utils';
import { TutorApi } from '../data/tutor-api';
import { TutorFormat } from '../data/tutor-format';
import { Animal, AnimalInput } from '../data/tutor.models';

const notBlank = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };
const notFuture = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value && control.value > clinicToday() ? { future: true } : null;

const SEXES = ['Macho', 'Fêmea'];

/** Data of an animal, new or existing. The page that hosts it sends the request. */
@Component({
  selector: 'vc-animal-form',
  imports: [ReactiveFormsModule, HlmAlertImports, HlmButton, HlmFieldImports, HlmInput, HlmSelectImports, HlmSpinner, LoadState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (species.data(); as options) {
      @if (options.length) {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="grid max-w-md gap-5" [attr.aria-busy]="busy()">
          <div hlmField>
            <label hlmFieldLabel for="animal-name">{{ t('tutor.animal.name') }}</label>
            <input hlmInput id="animal-name" formControlName="name" autocomplete="off" maxlength="255" required />
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-species">{{ t('tutor.animal.species') }}</label>
            <hlm-select formControlName="speciesId" [itemToString]="speciesName">
              <hlm-select-trigger buttonId="animal-species">
                <hlm-select-value [placeholder]="t('tutor.animal.choose')" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (item of options; track item.id) {
                  <hlm-select-item [value]="item.id">{{ item.name }}</hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          @if (breeds.data()?.length) {
            <div hlmField>
              <label hlmFieldLabel for="animal-breed">{{ t('tutor.animal.breed') }}</label>
              <hlm-select formControlName="breedId" [itemToString]="breedName">
                <hlm-select-trigger buttonId="animal-breed" aria-describedby="animal-breed-hint">
                  <hlm-select-value [placeholder]="t('tutor.animal.unknown')" />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  <hlm-select-item value="">{{ t('tutor.animal.unknown') }}</hlm-select-item>
                  @for (item of breeds.data(); track item.id) {
                    <hlm-select-item [value]="item.id">{{ item.name }}</hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
              <p id="animal-breed-hint" class="text-small text-ink-muted">{{ t('tutor.animal.breedHint') }}</p>
            </div>
          }

          <div hlmField>
            <label hlmFieldLabel for="animal-sex">{{ t('tutor.animal.sex') }}</label>
            <hlm-select formControlName="sex" [itemToString]="sexName">
              <hlm-select-trigger buttonId="animal-sex">
                <hlm-select-value [placeholder]="t('tutor.animal.choose')" />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-item value="Macho">{{ t('tutor.animal.male') }}</hlm-select-item>
                <hlm-select-item value="Fêmea">{{ t('tutor.animal.female') }}</hlm-select-item>
                @if (otherSex(); as value) {
                  <hlm-select-item [value]="value">{{ value }}</hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-color">{{ t('tutor.animal.color') }}</label>
            <input hlmInput id="animal-color" formControlName="color" autocomplete="off" maxlength="255" required />
            <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          </div>

          <div hlmField>
            <label hlmFieldLabel for="animal-birth">{{ t('tutor.animal.birthDate') }}</label>
            <input hlmInput id="animal-birth" type="date" formControlName="birthDate" [max]="today" aria-describedby="animal-birth-hint" />
            <p id="animal-birth-hint" class="text-small text-ink-muted">{{ t('tutor.animal.birthHint') }}</p>
            <hlm-field-error validator="future">{{ t('tutor.animal.future') }}</hlm-field-error>
          </div>

          @if (animal()) {
            <div hlmField>
              <label hlmFieldLabel for="animal-neutered">{{ t('tutor.animal.neutered') }}</label>
              <hlm-select formControlName="isNeutered" [itemToString]="neuteredName">
                <hlm-select-trigger buttonId="animal-neutered">
                  <hlm-select-value [placeholder]="t('tutor.animal.unknown')" />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  <hlm-select-item value="">{{ t('tutor.animal.unknown') }}</hlm-select-item>
                  <hlm-select-item value="yes">{{ t('tutor.animal.yes') }}</hlm-select-item>
                  <hlm-select-item value="no">{{ t('tutor.animal.no') }}</hlm-select-item>
                </hlm-select-content>
              </hlm-select>
            </div>

            <div hlmField>
              <label hlmFieldLabel for="animal-chip">{{ t('tutor.animal.microchip') }}</label>
              <input hlmInput id="animal-chip" formControlName="microchipNumber" autocomplete="off" maxlength="255" aria-describedby="animal-chip-hint" />
              <p id="animal-chip-hint" class="text-small text-ink-muted">{{ t('tutor.animal.microchipHint') }}</p>
            </div>
          }

          @if (failure(); as message) {
            <div hlmAlert variant="destructive" aria-live="assertive">
              <p hlmAlertDescription>{{ message }}</p>
            </div>
          }
          <button hlmBtn size="block" type="submit" [disabled]="busy()">
            @if (busy()) {
              <hlm-spinner [aria-label]="t('tutor.animal.saving')" />{{ t('tutor.animal.saving') }}
            } @else {
              {{ t(animal() ? 'tutor.animal.saveChanges' : 'tutor.animal.save') }}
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
export class AnimalForm implements OnInit {
  protected readonly t = injectT();
  private readonly api = inject(TutorApi);
  private readonly format = inject(TutorFormat);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly today = clinicToday();

  /** The animal being edited; without it, the form creates one and asks only for the essentials. */
  readonly animal = input<Animal>();
  readonly busy = input(false);
  readonly failure = input<string | null>(null);
  readonly save = output<AnimalInput>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank]],
    // Before the breed: choosing a species clears it.
    speciesId: ['', [Validators.required]],
    breedId: [''],
    sex: ['', [Validators.required]],
    color: ['', [notBlank]],
    birthDate: ['', [notFuture]],
    isNeutered: [''],
    microchipNumber: [''],
  });
  private readonly speciesId = toSignal(this.form.controls.speciesId.valueChanges, { initialValue: '' });

  protected readonly species = loaded(rxResource({ stream: () => this.api.species() }));
  /** Breed is optional: while it loads, or if it fails, the field is simply not offered. */
  protected readonly breeds = loaded(
    rxResource({ params: () => this.speciesId() || undefined, stream: ({ params }) => this.api.breeds(params) }),
  );
  /** The API stores free text, so the animal may have a value this form does not offer. */
  protected readonly otherSex = computed(() => {
    const sex = this.animal()?.sex;
    return sex && !SEXES.includes(sex) ? sex : null;
  });

  // What the selects show for each value.
  protected readonly speciesName = (id: string): string => this.species.data()?.find((s) => s.id === id)?.name ?? '';
  protected readonly breedName = (id: string): string => this.breeds.data()?.find((b) => b.id === id)?.name ?? '';
  protected readonly sexName = (value: string): string => this.format.sex(value) ?? '';
  protected readonly neuteredName = (value: string): string =>
    value ? this.t(value === 'yes' ? 'tutor.animal.yes' : 'tutor.animal.no') : '';

  constructor() {
    this.form.controls.speciesId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.breedId.setValue(''));
  }

  ngOnInit(): void {
    const animal = this.animal();
    if (!animal) return;
    this.form.patchValue({
      name: animal.name,
      speciesId: animal.speciesId,
      breedId: animal.breedId ?? '',
      sex: animal.sex,
      color: animal.color,
      birthDate: animal.birthDate ?? '',
      isNeutered: animal.isNeutered === null ? '' : animal.isNeutered ? 'yes' : 'no',
      microchipNumber: animal.microchipNumber ?? '',
    });
  }

  protected submit(): void {
    if (this.busy()) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    const value = this.form.getRawValue();
    this.save.emit({
      name: value.name.trim(),
      speciesId: value.speciesId,
      breedId: value.breedId || null,
      sex: value.sex,
      color: value.color.trim(),
      birthDate: value.birthDate || null,
      isNeutered: value.isNeutered ? value.isNeutered === 'yes' : null,
      microchipNumber: value.microchipNumber.trim() || null,
    });
  }
}
