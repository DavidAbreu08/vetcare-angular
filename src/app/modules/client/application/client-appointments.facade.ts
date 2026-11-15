import { apiErrorMessage } from '../../../core/services/error.service';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { User } from '../../../features/users/models/user.model';
import { ClinicHours, Reservation } from '../../../features/reservations/models/reservation.model';
import { partitionAppointments } from './appointment-presenter';

/** Provided by the route component: UI state never leaks between users or views. */
@Injectable()
export class ClientAppointmentsFacade {
  private readonly users = inject(UserService);
  private readonly reservations = inject(ReservationService);
  private readonly destroyRef = inject(DestroyRef);
  readonly hours = signal<ClinicHours | null>(null);
  readonly user = signal<User | null>(null);
  readonly appointments = signal<Reservation[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  get history() { return partitionAppointments(this.appointments()); }

  loadCalendar(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ user: this.users.getUserProfile(), appointments: this.reservations.getReservationsByClient(), hours: this.reservations.getClinicHours() })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({ next: data => { this.user.set(data.user); this.appointments.set(data.appointments); this.hours.set(data.hours); },
        error: () => this.error.set('Não foi possível carregar as consultas.') });
  }

  loadHistory(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.reservations.getReservationsByClient().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({ next: data => this.appointments.set(data), error: () => this.error.set('Não foi possível carregar as consultas.') });
  }

  replyToReschedule(id: string, response: 'accept' | 'reject', onSaved: () => void): void {
    if (this.saving()) return;
    this.saving.set(true);
    const command = response === 'accept'
      ? this.reservations.confirmRescheduledReservation(id, { status: 'confirmed' })
      : this.reservations.rejectRescheduledReservation(id);
    command.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: () => { onSaved(); this.loadHistory(); },
      error: error => this.error.set(apiErrorMessage(error, 'Não foi possível guardar a resposta. Atualize as consultas e tente novamente.'))
    });
  }
}
