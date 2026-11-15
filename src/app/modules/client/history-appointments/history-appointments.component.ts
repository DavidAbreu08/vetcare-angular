import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ClientAppointmentsFacade } from '../application/client-appointments.facade';
import { CommonModule } from '@angular/common';
import { Component, OnInit, DestroyRef, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RescheduleConfirmComponent } from './dialog/reschedule-confirm/reschedule-confirm.component';
import { NotificationService } from '../../../core/services/notification.service';

interface Appointment {
  id: string;
  date: string;
  animalName: string;
  reason: string;
  status?: string;
}

@Component({
  selector: 'app-history-appointments',
  providers: [ClientAppointmentsFacade],
  imports: [
    CommonModule
  ],
  templateUrl: './history-appointments.component.html',
  styleUrl: './history-appointments.component.scss',
  standalone: true,
})
export class HistoryAppointmentsComponent implements OnInit {
  get activeAppointments() { return this.facade.history.active; }
  get historyAppointments() { return this.facade.history.history; }

  constructor(
    private readonly notificationService: NotificationService,
    private readonly dialog: MatDialog
  ) {}

  private readonly facade = inject(ClientAppointmentsFacade);
  private readonly destroyRef = inject(DestroyRef);
  public get isLoading() { return this.facade.loading(); }
  public get isSaving() { return this.facade.saving(); }
  public get error() { return this.facade.error(); }
  ngOnInit(): void { this.load(); }
  public load(): void { this.facade.loadHistory(); }

  public openRescheduleModal(appointment: Appointment): void {
    if (this.isSaving || appointment.status !== 'rescheduled') return;
    this.dialog.open(RescheduleConfirmComponent, { width: '400px', data: { appointment } })
      .afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => {
        if (result !== 'accept' && result !== 'reject') return;
        this.facade.replyToReschedule(appointment.id, result, () => this.notificationService.showSuccess('Resposta ao reagendamento guardada.'));
      });
  }
}
