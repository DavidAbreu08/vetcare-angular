import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ReservationService } from '../../../core/services/reservation.service';
import { Reservation } from '../../../features/reservations/models/reservation.model';
@Injectable()
export class EmployeeAgendaFacade {
  private readonly reservations = inject(ReservationService);
  private readonly destroyRef = inject(DestroyRef);
  readonly data = signal<Reservation[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  load(): void {
    if (this.loading()) return;
    this.loading.set(true); this.error.set(null);
    this.reservations.getReservationsByEmployee().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false))).subscribe({
      next: data => this.data.set(data), error: () => this.error.set('Não foi possível carregar a sua agenda.')
    });
  }
}
