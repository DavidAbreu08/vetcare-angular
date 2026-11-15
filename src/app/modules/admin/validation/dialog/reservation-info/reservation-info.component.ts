import { apiErrorMessage } from '../../../../../core/services/error.service';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, model } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from '@angular/material/dialog';
import { ReservationService } from '../../../../../core/services/reservation.service';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize, tap } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { UpdateReservationComponent } from '../update-reservation/update-reservation.component';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { NotificationService } from '../../../../../core/services/notification.service';

@Component({
  selector: 'app-reservation-info',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
  ],
  templateUrl: './reservation-info.component.html',
  styleUrl: './reservation-info.component.scss',
})
export class ReservationInfoComponent {
  public isSaving = false;
  public formSelectEmployee!: FormGroup;
  public formatedDate!: string;
  public employees: any[] = [];
  public reservationsAtDate: any[] = [];

  private readonly destroyRef = inject(DestroyRef);
  dialog = inject(MatDialog);
  selectedDate = model<Date | null>(null);

  readonly dialogRef = inject(MatDialogRef<ReservationInfoComponent>);
  readonly data = inject<any>(MAT_DIALOG_DATA);

  rescheduleData: {
    newDate?: Date;
    newTimeStart?: string;
    newTimeEnd?: string;
  } | null = null;

  constructor(
    private readonly reservationService: ReservationService,
    private readonly fb: FormBuilder,
    private readonly notificationService: NotificationService,
  ) {}

  ngOnInit(): void {
    this.formSelectEmployee = this.fb.group({
      employeeId: [this.data.reservation.employee?.id ?? '', Validators.required],
      rescheduleNote: [''],
    });

    const isoDate = this.data.reservation.date;
    const dateObj = new Date(isoDate);
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    this.formatedDate = `${day}-${month}-${year}`;

    this.loadEmployeesAvailable(dateObj);

    this.reservationAtDate();
  }

  public closeDialog(): void {
    this.dialogRef.close();
  }

  public reservationAtDate(): void {
    const selectedDate = new Date(this.data.reservation.date);
    const selectedDateString = selectedDate.toISOString().split('T')[0];

    this.reservationService
      .getAllReservations()
      .pipe(
        tap((reservations) => {
          const reservationsOnDate = reservations.filter((r: any) => {
            const reservationDateString = new Date(r.date)
              .toISOString()
              .split('T')[0];
            return (
              reservationDateString === selectedDateString &&
              r.status === 'confirmed'
            );
          });

          this.reservationsAtDate = reservationsOnDate;
        })
      )
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({error: error => this.notificationService.showError(apiErrorMessage(error))});
  }

  private loadEmployeesAvailable(date: Date): void {
    this.reservationService
      .getEmployees(date)
      .pipe(
        tap((employees) => {
          this.employees = employees;
        })
      )
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({error: error => this.notificationService.showError(apiErrorMessage(error))});
  }

  public openRescheduleDialog(): void {
    const dialogRef = this.dialog.open(UpdateReservationComponent, {
      width: '500px',
      data: {
        currentDate: this.data.reservation.date,
        currentStart: this.data.reservation.timeStart,
        currentEnd: this.data.reservation.timeEnd,
      },
    });

    dialogRef.afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      if (result) {
        console.log(result);
        this.rescheduleData = result;
      }
    });
  }

  public acceptReservation(): void {
    if (this.isSaving || this.formSelectEmployee.invalid) return;
    const { employeeId, rescheduleNote } = this.formSelectEmployee.value;
    const id = this.data.reservation.id;
    const command = this.rescheduleData
      ? this.reservationService.updateReservationStatus(id, {
          ...this.rescheduleData,
          newDate: this.rescheduleData.newDate ? this.formatLocalDate(this.rescheduleData.newDate) : undefined,
          employeeId, status: 'rescheduled', rescheduleNote
        })
      : this.data.reservation.status === 'pending'
        ? this.reservationService.confirmPendingReservation(id, { employeeId, status: 'confirmed', confirmationNote: rescheduleNote })
        : this.reservationService.updateReservationStatus(id, {employeeId, status: 'confirmed', rescheduleNote});
    this.isSaving = true;
    command.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isSaving = false)).subscribe({
      next: () => { this.notificationService.showSuccess('Reserva atualizada com sucesso.'); this.dialogRef.close(true); },
      error: error => this.notificationService.showError(apiErrorMessage(error, 'Não foi possível atualizar a reserva.'))
    });
  }

  private formatLocalDate(value: Date | string): string {
    if (typeof value === 'string') return value.slice(0, 10);
    return [value.getFullYear(), String(value.getMonth()+1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
  }

  public canShowButton(): boolean {
    return !!(this.data.reservation.status === 'pending' || this.data.reservation.status === 'rescheduled')
  }
}
