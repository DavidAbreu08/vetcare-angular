import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { ReservationService } from '../../../core/services/reservation.service';
import { UserService } from '../../../core/services/user.service';
import { AnimalService } from '../../../core/services/animal.service';
import { User } from '../../../features/users/models/user.model';
import { ClinicHours, Reservation } from '../../../features/reservations/models/reservation.model';

/** One instance per administrative view; HTTP transport remains in data-access. */
@Injectable()
export class AdminReservationsFacade {
  private readonly reservations = inject(ReservationService);
  private readonly users = inject(UserService);
  private readonly animals = inject(AnimalService);
  private readonly destroyRef = inject(DestroyRef);
  readonly hours = signal<ClinicHours | null>(null);
  readonly user = signal<User | null>(null);
  readonly totalClients = signal(0);
  readonly totalEmployees = signal(0);
  readonly totalAnimals = signal(0);
  readonly data = signal<Reservation[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  get pending() { return this.data().filter(r => r.status === 'pending'); }
  get rescheduled() { return this.data().filter(r => r.status === 'rescheduled'); }
  get cancelled() { return this.data().filter(r => r.status === 'cancelled'); }
  get recentPending() { return this.pending.sort((a,b) => b.date.localeCompare(a.date)).slice(0,5); }
  get today() {
    const now = new Date();
    const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
    return this.data().filter(r => r.date.slice(0,10) === date && r.status !== 'cancelled').sort((a,b) => a.timeStart.localeCompare(b.timeStart));
  }
  loadDashboard(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    forkJoin({ user: this.users.getUserProfile(), clients: this.users.getAllClients(), employees: this.users.getAllEmployees(), animals: this.animals.getAllAnimals(), reservations: this.reservations.getAllReservations() })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({ next: result => {
        this.user.set(result.user); this.totalClients.set(result.clients.length); this.totalEmployees.set(result.employees.length);
        this.totalAnimals.set(result.animals.length); this.data.set(result.reservations);
      }, error: () => this.error.set('Não foi possível carregar o painel. Tente novamente.') });
  }
  loadCalendar(): void {
    if (this.loading()) return;
    this.loading.set(true); this.error.set(null);
    forkJoin({reservations: this.reservations.getAllReservations(), hours: this.reservations.getClinicHours()})
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({next: result => { this.data.set(result.reservations); this.hours.set(result.hours); }, error: () => this.error.set('Não foi possível carregar o calendário.')});
  }
  loadValidation(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set(null);
    this.reservations.getAllReservations().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({ next: data => this.data.set(data), error: () => this.error.set('Não foi possível carregar as reservas.') });
  }
}
