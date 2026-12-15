import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { HlmButton } from '@ui/button';
import { HlmFieldImports } from '@ui/field';
import { HlmInput } from '@ui/input';
import { injectT } from '../../../core/i18n/i18n';
import { LoadState } from '../../../shared/load-state';
import { loaded } from '../../../shared/loaded';
import { emailValidator, normalizeEmail, revealErrors } from '../../auth/ui/form-utils';
import { injectAction } from '../data/action';
import { ManageApi } from '../data/manage-api';
import { EmployeeItem } from '../ui/employee-item';
import { ActionNotice, EmptyState } from '../ui/notices';

const notBlank = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };
const digits = (value: string) => value.replace(/\s/g, '');
const phone = (control: AbstractControl<string>): ValidationErrors | null =>
  /^(\d{9})?$/.test(digits(control.value)) ? null : { phone: true };

@Component({
  selector: 'vc-manage-team',
  imports: [ReactiveFormsModule, HlmButton, HlmFieldImports, HlmInput, LoadState, ActionNotice, EmptyState, EmployeeItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-display text-title">{{ t('manage.team.title') }}</h1>
      @if (!adding()) {
        <button hlmBtn type="button" (click)="open()">{{ t('manage.team.add') }}</button>
      }
    </div>

    @if (adding()) {
      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        novalidate
        class="mb-5 grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2"
        [attr.aria-busy]="action.busy()"
      >
        <h2 class="font-display text-subheading sm:col-span-2">{{ t('manage.team.add') }}</h2>
        <div hlmField class="sm:col-span-2">
          <label hlmFieldLabel for="person-name">{{ t('common.name') }}</label>
          <input hlmInput id="person-name" formControlName="name" maxlength="150" autocomplete="off" required />
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
        </div>
        <div hlmField>
          <label hlmFieldLabel for="person-email">{{ t('common.email') }}</label>
          <input hlmInput id="person-email" type="email" formControlName="email" autocomplete="off" aria-describedby="person-email-hint" required />
          <p id="person-email-hint" class="text-small text-ink-muted">{{ t('manage.team.emailHint') }}</p>
          <hlm-field-error validator="required">{{ t('common.required') }}</hlm-field-error>
          <hlm-field-error validator="email">{{ t('common.invalidEmail') }}</hlm-field-error>
        </div>
        <div hlmField>
          <label hlmFieldLabel for="person-phone">{{ t('manage.team.phone') }}</label>
          <input hlmInput id="person-phone" type="tel" formControlName="phone" autocomplete="off" />
          <hlm-field-error validator="phone">{{ t('manage.team.phoneError') }}</hlm-field-error>
        </div>
        <vc-action-notice class="sm:col-span-2" [failure]="action.failure()" />
        <div class="flex flex-wrap gap-2 sm:col-span-2">
          <button hlmBtn type="submit" [disabled]="action.busy()">{{ t('manage.save') }}</button>
          <button hlmBtn type="button" variant="outline" [disabled]="action.busy()" (click)="adding.set(false)">{{ t('manage.cancel') }}</button>
        </div>
      </form>
    } @else {
      <vc-action-notice class="mb-3" [success]="created()" />
    }

    @if (employees.data(); as list) {
      @if (list.length) {
        @if (services.data(); as offered) {
          <ul class="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            @for (employee of list; track employee.id) {
              <li><vc-employee-item [employee]="employee" [services]="offered" (updated)="employees.reload()" /></li>
            }
          </ul>
        } @else {
          <vc-load-state [error]="services.error()" (retry)="services.reload()" />
        }
      } @else if (!adding()) {
        <vc-empty-state [heading]="t('manage.team.emptyTitle')" [text]="t('manage.team.emptyText')" />
      }
    } @else {
      <vc-load-state [error]="employees.error()" (retry)="employees.reload()" />
    }
  `,
})
export class TeamPage {
  protected readonly t = injectT();
  private readonly api = inject(ManageApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly action = injectAction();
  protected readonly employees = loaded(rxResource({ stream: () => this.api.employees() }));
  protected readonly services = loaded(rxResource({ stream: () => this.api.services() }));
  protected readonly adding = signal(false);
  protected readonly created = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [notBlank]],
    email: ['', [Validators.required, emailValidator]],
    phone: ['', [phone]],
  });

  protected open(): void {
    this.action.clear();
    this.created.set(null);
    this.form.reset();
    this.adding.set(true);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('#person-name')?.focus());
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      revealErrors(this.form, this.host);
      return;
    }
    const value = this.form.getRawValue();
    const name = value.name.trim();
    const write = this.api.createEmployee({ name, email: normalizeEmail(value.email), phone: digits(value.phone) || null });
    if (await this.action.run(write, this.t('manage.team.conflict'))) {
      this.created.set(this.t('manage.team.created', { name }));
      this.adding.set(false);
      this.employees.reload();
    }
  }
}
