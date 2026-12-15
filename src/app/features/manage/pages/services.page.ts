import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { revealErrors } from '../../auth/ui/form-utils';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';
import { ManagedService, freeServiceCode } from '../data/manage.models';
import { ActionNotice, EmptyState } from '../ui/notices';

const notBlank = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };
/** 5..1440, multiple of 5 (CreateClinicServiceDto). */
const duration = (control: AbstractControl<number | null>): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'number' && value >= 5 && value <= 1440 && value % 5 === 0 ? null : { duration: true };
};

@Component({
  selector: 'vc-manage-services',
  imports: [ReactiveFormsModule, HlmButton, HlmFieldImports, HlmInput, LoadState, ActionNotice, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-display text-title">{{ t('manage.services.title') }}</h1>
      @if (!editing()) {
        <button hlmBtn type="button" (click)="open(null)">{{ t('manage.services.add') }}</button>
      }
    </div>

    @if (editing(); as target) {
      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        novalidate
        class="mb-5 grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[2fr_1fr]"
        [attr.aria-busy]="action.busy()"
      >
        <h2 class="font-display text-subheading sm:col-span-2">
          {{ target.service ? t('manage.editItem', { name: target.service.name }) : t('manage.services.add') }}
        </h2>
        <div hlmField>
          <label hlmFieldLabel for="service-name">{{ t('manage.name') }}</label>
          <input hlmInput id="service-name" formControlName="name" maxlength="100" autocomplete="off" required />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
        </div>
        <div hlmField>
          <label hlmFieldLabel for="service-duration">{{ t('manage.services.duration') }}</label>
          <input
            hlmInput
            id="service-duration"
            type="number"
            min="5"
            max="1440"
            step="5"
            formControlName="durationMinutes"
            aria-describedby="service-duration-hint"
            required
          />
          <p id="service-duration-hint" class="text-small text-ink-muted">{{ t('manage.services.durationHint') }}</p>
          <hlm-field-error validator="duration">{{ t('manage.services.durationError') }}</hlm-field-error>
        </div>
        <div hlmField class="sm:col-span-2">
          <label hlmFieldLabel for="service-description">{{ t('manage.services.description') }}</label>
          <input hlmInput id="service-description" formControlName="description" maxlength="240" autocomplete="off" />
        </div>
        <vc-action-notice class="sm:col-span-2" [failure]="action.failure()" />
        <div class="flex flex-wrap gap-2 sm:col-span-2">
          <button hlmBtn type="submit" [disabled]="action.busy()">{{ t('manage.save') }}</button>
          <button hlmBtn type="button" variant="outline" [disabled]="action.busy()" (click)="close()">{{ t('manage.cancel') }}</button>
        </div>
      </form>
    } @else {
      <vc-action-notice class="mb-3" [failure]="action.failure()" />
    }

    @if (services.data(); as list) {
      @if (list.length) {
        <ul class="divide-y divide-line rounded-lg border border-line bg-surface">
          @for (service of list; track service.id) {
            <li class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div class="min-w-0 flex-1 basis-48">
                <p class="font-display font-extrabold break-words">{{ service.name }}</p>
                <p class="text-small break-words text-ink-muted">
                  @if (service.durationMinutes) {
                    {{ t('manage.services.minutes', { count: service.durationMinutes }) }}
                  }
                  @if (service.description) {
                    · {{ service.description }}
                  }
                </p>
              </div>
              @if (!service.isActive) {
                <span class="rounded-pill bg-status-cancel-bg px-2.5 py-0.5 text-small font-bold text-status-cancel">
                  {{ t('manage.services.inactive') }}
                </span>
              }
              <div class="flex gap-2">
                <button hlmBtn variant="outline" type="button" [attr.aria-label]="t('manage.editItem', { name: service.name })" [disabled]="action.busy()" (click)="open(service)">
                  {{ t('manage.edit') }}
                </button>
                <button hlmBtn variant="outline" type="button" [disabled]="action.busy()" (click)="toggle(service)">
                  {{ t(service.isActive ? 'manage.services.deactivate' : 'manage.services.activate') }}
                  <span class="sr-only">{{ service.name }}</span>
                </button>
              </div>
            </li>
          }
        </ul>
      } @else if (!editing()) {
        <vc-empty-state [heading]="t('manage.services.emptyTitle')" [text]="t('manage.services.emptyText')" />
      }
    } @else {
      <vc-load-state [error]="services.error()" (retry)="services.reload()" />
    }
  `,
})
export class ServicesPage {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly action = injectAction();
  protected readonly services = loaded(rxResource({ stream: () => this.api.services() }));
  /** The open form: for a service, or for a new one when `service` is null. */
  protected readonly editing = signal<{ service: ManagedService | null } | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank]],
    description: [''],
    durationMinutes: [30 as number | null, [Validators.required, duration]],
  });

  protected open(service: ManagedService | null): void {
    this.action.clear();
    this.form.reset({
      name: service?.name ?? '',
      description: service?.description ?? '',
      durationMinutes: service ? service.durationMinutes : 30,
    });
    this.editing.set({ service });
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#service-name')?.focus());
  }

  protected close(): void {
    this.action.clear();
    this.editing.set(null);
  }

  protected async submit(): Promise<void> {
    const target = this.editing();
    if (!target) return;
    const { name, description, durationMinutes } = this.form.getRawValue();
    if (this.form.invalid || durationMinutes === null) {
      revealErrors(this.form, this.host);
      return;
    }
    const input = { name: name.trim(), description: description.trim() || null, durationMinutes };
    const others = (this.services.data() ?? []).filter((s) => s.id !== target.service?.id);
    if (others.some((s) => s.name.toLowerCase() === input.name.toLowerCase())) {
      this.action.fail(this.t('manage.services.duplicate'));
      return;
    }
    const write = target.service
      ? this.api.updateService(target.service.id, input)
      : this.api.createService(freeServiceCode(input.name, new Set(others.map((s) => s.code))), input);
    if (await this.action.run(write, this.t('manage.services.conflict'))) {
      this.editing.set(null);
      this.services.reload();
    }
  }

  protected async toggle(service: ManagedService): Promise<void> {
    const write = this.api.updateService(service.id, { isActive: !service.isActive });
    if (await this.action.run(write, this.t('errors.unexpected'))) this.services.reload();
  }
}
