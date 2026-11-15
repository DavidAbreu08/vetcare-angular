import { ClinicHours } from '../../../../../features/reservations/models/reservation.model';
import { NotificationService } from '../../../../../core/services/notification.service';
import { apiErrorMessage } from '../../../../../core/services/error.service';
import { DestroyRef, inject as injectView } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of, switchMap } from 'rxjs';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogContent, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSelectModule } from '@angular/material/select';
import { UserService } from '../../../../../core/services/user.service';
import { AnimalService } from '../../../../../core/services/animal.service';
import { ReservationService } from '../../../../../core/services/reservation.service';
import { CommonModule } from '@angular/common';
import { map, tap } from 'rxjs';
import { TimePickerComponent } from '../../../../../shared/time-picker/time-picker.component';

export interface DialogData {
  date: Date;
}

@Component({
  selector: 'app-schedule-event',
  imports: [
    MatFormFieldModule,
    MatInputModule,
    FormsModule,
    MatButtonModule,
    MatDialogContent,
    MatIconModule,
    MatDatepickerModule,
    ReactiveFormsModule,
    MatSelectModule,
    CommonModule,
    MatDialogModule,
    TimePickerComponent,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './schedule-event.component.html',
  styleUrls: ['./schedule-event.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})

//TODO: Restrict the information that can be entered in the form fields. Right now everything has Any type
export class ScheduleEventComponent implements OnInit {
  readonly dialogRef = inject(MatDialogRef<ScheduleEventComponent>);
  readonly data = inject<DialogData>(MAT_DIALOG_DATA);
  readonly date = this.data.date;

  public clinicHours: ClinicHours | null = null;
  public selectedTime: string | null = null;

  private readonly destroyRef = injectView(DestroyRef);
  private allClients: any[] = [];
  public isSaving = false;
  public clients: any[] = [];
  public animals: any[] = [];
  public employees: any[] = [];
  public dataString: string = '';

  public filterValue: string = '';

  public formEvent!: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    private readonly userService: UserService,
    private readonly animalService: AnimalService,
    private readonly reservationService: ReservationService,
    private readonly notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.formEvent = this.fb.group({
      clientId: ['', Validators.required],
      animalId: ['', Validators.required],
      reason: ['', Validators.required],
      employee: ['', Validators.required],
      dateInput: [this.date, Validators.required],
      time: ['', Validators.required],
    });

    this.loadClients();
    this.reservationService.getClinicHours().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next: hours => this.clinicHours = hours, error: error => this.notificationService.showError(apiErrorMessage(error))});

    this.formEvent.get('clientId')?.valueChanges.pipe(
      switchMap(clientId => {
        this.animals = [];
        this.formEvent.get('animalId')?.reset('');
        return clientId ? this.animalService.getAnimalsByClient(clientId).pipe(catchError(() => of([]))) : of([]);
      }), takeUntilDestroyed(this.destroyRef)
    ).subscribe(animals => this.animals = animals);

    this.loadEmployeesAvailable(this.date);
  }

  get reason() {
    return this.formEvent.get('reason')
  }

  public filterOptions(event: EventTarget | null): void {
    const term = ((event as HTMLInputElement | null)?.value ?? '').trim().toLowerCase();
    this.clients = this.allClients.filter(client => client.name.toLowerCase().includes(term));
  }
  public loadClients(): void {
    this.userService.getAllClients().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: clients => { this.allClients = clients; this.clients = clients; },
      error: () => this.clients = []
    });
  }

  public loadEmployeesAvailable(date: Date) {
    this.reservationService.getEmployees(date)
    .pipe(
      tap((employees) => {
        this.employees = employees;
      })
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({error: error => this.notificationService.showError(apiErrorMessage(error))});
  }

  public onTimeSelected(time: string) {
    this.selectedTime = time;
    this.formEvent.controls['time'].setValue(time);
  }


  public submitReservation() {
    if (this.isSaving || !this.clinicHours) return;
    if (this.formEvent.invalid){
      console.error('Form is invalid:', this.formEvent.errors);
      return;
    }

    const { clientId, animalId, reason, dateInput, employee } = this.formEvent.value;

    const reservationPayload = {
      ownerId: clientId,
      animalId,
      reason,
      date: dateInput instanceof Date ? [dateInput.getFullYear(), String(dateInput.getMonth()+1).padStart(2,'0'), String(dateInput.getDate()).padStart(2,'0')].join('-') : String(dateInput).slice(0,10),
      timeStart: String(this.selectedTime),
      timeEnd: (() => { const [h,m] = String(this.selectedTime).split(':').map(Number); const end = h*60+m+(this.clinicHours?.slotDurationMinutes ?? 30); return String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0'); })(),
      employeeId: employee,
    };
    console.log('Submitting reservation with payload:', reservationPayload);

    this.isSaving = true;
    this.reservationService.createReservation(reservationPayload).pipe(finalize(() => this.isSaving = false)).subscribe({
      next: (response) => {
        console.log('Reservation created successfully:', response);
        this.dialogRef.close(true);
      },
      error: (error) => {
        this.notificationService.showError(apiErrorMessage(error, 'Não foi possível guardar a reserva.'));
      },
    });
  }
}
