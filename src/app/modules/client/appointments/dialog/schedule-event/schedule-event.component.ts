import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ClinicHours } from '../../../../../features/reservations/models/reservation.model';
import { clinicDate, withinClinicHours } from '../../../../../features/reservations/application/clinic-time';
import { apiErrorMessage } from '../../../../../core/services/error.service';
import { finalize } from 'rxjs';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NotificationService } from '../../../../../core/services/notification.service';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { UserInterface } from '../../../../../core/interfaces/user.interface';
import { TranslateModule } from '@ngx-translate/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { AnimalService } from '../../../../../core/services/animal.service';
import { ReservationService } from '../../../../../core/services/reservation.service';

export interface DialogData {
  date: string;
  id: string;
  hours: ClinicHours;
}

@Component({
  selector: 'app-schedule-event',
  imports: [
    CommonModule,
    TranslateModule,
    MatFormFieldModule, 
    MatInputModule, 
    FormsModule, 
    MatButtonModule, 
    MatIconModule,
    MatDatepickerModule,
    ReactiveFormsModule,
  ],
  templateUrl: './schedule-event.component.html',
  styleUrl: './schedule-event.component.scss',
  providers: [provideNativeDateAdapter()],
  standalone: true
})

export class ScheduleEventComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  public readonly dialogRef = inject(MatDialogRef<ScheduleEventComponent>);
  readonly data = inject<DialogData>(MAT_DIALOG_DATA);

  public isSaving = false;
  public form!: FormGroup;
  public animals: any[] = [];
  public userInfo: UserInterface = {} as UserInterface;

  constructor(
      private readonly fb: FormBuilder,
      private readonly animalService: AnimalService,
      private readonly reservationService: ReservationService,
      private readonly notificationService: NotificationService,

  ) {}
  
  ngOnInit(): void {
    console.log('Dialog data:', this.data);

    this.form = this.fb.group({
      animal: ['', Validators.required],
      date: [this.data.date, Validators.required],
      startTime: ['', Validators.required],
      description: ['', Validators.required],
    });

    // Simulate fetching animals and user info
    this.animalService.getAnimalsByClient(this.data.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: animals => this.animals = animals,
      error: error => this.notificationService.showError(apiErrorMessage(error, 'Não foi possível carregar os animais.'))
    });

  }

  get animal() {
    return this.form.get('animal');
  }
  get date() {
    return this.form.get('date');
  }
  get startTime() {
    return this.form.get('startTime');
  }
  get description() {
    return this.form.get('description');
  }

  public onSubmit(): void {
    if (this.isSaving) return;
    if (this.form.invalid) {
      if (!this.animal?.value) {
        this.notificationService.showError('Por favor, selecione um animal.');
        return;
      }
      this.notificationService.showError('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const startTimeStr = this.startTime?.value; // ex: '16:00'
    // Converter para Date e somar 30 minutos
    const [hours, minutes] = startTimeStr.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);
    const endDate = new Date(startDate.getTime() + (this.data.hours.slotDurationMinutes ?? 30) * 60000); // 30 minutos em ms
    const endTimeStr = endDate.toTimeString().slice(0,5); // 'HH:mm'

    const selectedDate = clinicDate(this.date?.value);
    const start = new Date(selectedDate+'T'+startTimeStr+':00');
    const end = new Date(selectedDate+'T'+endTimeStr+':00');
    if (!withinClinicHours(start, end, this.data.hours)) {
      this.notificationService.showError('Escolha um horário dentro do funcionamento da clínica.');
      return;
    }
    const eventData = this.form.value;

    this.isSaving = true;
    this.reservationService.createReservation({
      animalId: this.animal?.value,
      date: selectedDate,
      timeStart: startTimeStr,
      timeEnd: endTimeStr,
      reason: this.description?.value,
    }).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.isSaving = false)).subscribe({
      next: (response) => {
        this.notificationService.showSuccess('Evento agendado com sucesso!');
        this.dialogRef.close(eventData);
      },
      error: (error) => {
        this.notificationService.showError(apiErrorMessage(error, 'Não foi possível guardar a marcação.'));
        console.error('Erro ao agendar evento:', error);
      }
    });
  }

}
