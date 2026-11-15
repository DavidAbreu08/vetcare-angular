import { apiErrorMessage } from '../../../../../core/services/error.service';
import { DestroyRef, inject as injectView } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of, switchMap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ReservationService } from '../../../../../core/services/reservation.service';
import { AnimalService } from '../../../../../core/services/animal.service';
import { UserService } from '../../../../../core/services/user.service';
import { map, tap } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from '../../../../../core/services/notification.service';

@Component({
  selector: 'app-event-create-by-hours',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatIconModule
  ],
  templateUrl: './event-create-by-hours.component.html',
  styleUrl: './event-create-by-hours.component.scss',
  standalone: true,
})
export class EventCreateByHoursComponent implements OnInit{
  public formEvent!: FormGroup;
  private readonly destroyRef = injectView(DestroyRef);
  private allClients: any[] = [];
  public isSaving = false;
  public clients: any[] = [];
  public animals: any[] = [];
  public employees: any[] = [];

  
  public filterValue: string = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { start: string; end: string; allDay: boolean },
    private readonly dialogRef: MatDialogRef<EventCreateByHoursComponent>,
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
      employeeId: ['', Validators.required],
      date: [{ value: this.data.start.split('T')[0], disabled: true }, Validators.required], // Pre-filled date
      startTime: [{ value: this.formatTime(this.data.start), disabled: true }, Validators.required], // Pre-filled start time
      endTime: [{ value: this.formatTime(this.data.end), disabled: true }, Validators.required], // Pre-filled end time
    });

    this.loadClients();

    this.formEvent.get('clientId')?.valueChanges.pipe(
      switchMap(clientId => {
        this.animals = [];
        this.formEvent.get('animalId')?.reset('');
        return clientId ? this.animalService.getAnimalsByClient(clientId).pipe(catchError(() => of([]))) : of([]);
      }), takeUntilDestroyed(this.destroyRef)
    ).subscribe(animals => this.animals = animals);

    this.loadEmployeesAvailable(new Date(this.data.start));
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

  private formatTime(dateTime: string): string { return dateTime.split('T')[1].slice(0,5); }

  private loadEmployeesAvailable(date: Date): void {
    this.reservationService.getEmployees(date).pipe(
      tap((employees) => {
        this.employees = employees;
      })
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({error: error => this.notificationService.showError(apiErrorMessage(error))});
  }

  public onCancel(): void {
    this.dialogRef.close();
  }
  
  public onSave(): void {
    if (this.isSaving) return;
    if (this.formEvent.invalid) {
      this.notificationService.showError('Por favor, preencha corretamente todos os campos.');
      return;
    }
    if (this.formEvent.valid) {
      const formValue = this.formEvent.getRawValue();
      const dto = {
        animalId: formValue.animalId,
        ownerId: formValue.clientId,
        date: formValue.date,
        timeStart: formValue.startTime,
        timeEnd: formValue.endTime,
        reason: formValue.reason,
        employeeId: formValue.employeeId
      };
  
      this.isSaving = true;
      this.reservationService.createReservation(dto).pipe(finalize(() => this.isSaving = false)).subscribe({
        next: (reservation) => {
          this.notificationService.showSuccess('Evento adicionado com sucesso!');
          this.dialogRef.close(reservation);
        },
        error: (error) => {
          const backendMessage = apiErrorMessage(error, 'Não foi possível adicionar o evento.');
          this.notificationService.showError(backendMessage);
        }
      });
    }
  }
}
