import { Injectable } from '@angular/core';
import {
  finalize,
  Observable,
  shareReplay,
  Subject,
  takeUntil,
  tap,
} from 'rxjs';
import { ReservationsApiService } from '../../features/reservations/data-access/reservations-api.service';
import {
  ClinicHours,
  ConfirmReservationRequest,
  CreateReservationRequest,
  Reservation,
  UpdateReservationRequest,
} from '../../features/reservations/models/reservation.model';
import { AuthService } from '../../modules/auth/auth.service';
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly pending = new Map<string, Observable<Reservation[]>>();
  private readonly changes = new Subject<void>();
  private readonly cancelled = new Subject<void>();
  readonly changes$ = this.changes.asObservable();
  constructor(
    private readonly api: ReservationsApiService,
    auth: AuthService,
  ) {
    auth.sessionChanges$.subscribe(() => {
      this.pending.clear();
      this.cancelled.next();
    });
  }
  /** Share only requests currently in flight; entering a view always revalidates. */
  private read(
    key: string,
    load: () => Observable<Reservation[]>,
  ): Observable<Reservation[]> {
    const existing = this.pending.get(key);
    if (existing) return existing;
    const request = load().pipe(
      takeUntil(this.cancelled),
      finalize(() => {
        if (this.pending.get(key) === request) this.pending.delete(key);
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.pending.set(key, request);
    return request;
  }
  private write(request: Observable<Reservation>) {
    return request.pipe(
      tap(() => {
        this.pending.clear();
        this.cancelled.next();
        this.changes.next();
      }),
    );
  }
  getAllReservations() {
    return this.read('all', () => this.api.all());
  }
  getReservationsByClient() {
    return this.read('client', () => this.api.client());
  }
  getReservationsByEmployee() {
    return this.read('employee', () => this.api.employee());
  }
  getReservations(id: string, date: string) {
    return this.read(id + '/' + date, () =>
      this.api.byEmployeeAndDate(id, date),
    );
  }
  createReservation(dto: CreateReservationRequest) {
    return this.write(this.api.create(dto));
  }
  updateReservationStatus(id: string, dto: UpdateReservationRequest) {
    return this.write(this.api.update(id, dto));
  }
  confirmPendingReservation(id: string, dto: ConfirmReservationRequest) {
    return this.write(this.api.confirmPending(id, dto));
  }
  confirmRescheduledReservation(id: string, dto: ConfirmReservationRequest) {
    return this.write(this.api.confirmRescheduled(id, dto));
  }
  rejectRescheduledReservation(id: string, note?: string) {
    return this.write(this.api.rejectRescheduled(id, note));
  }
  getEmployees(date: Date | string) {
    return this.api.availableEmployees(
      typeof date === 'string'
        ? date
        : [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0'),
          ].join('-'),
    );
  }
  getClinicHours(): Observable<ClinicHours> {
    return this.api.clinicHours();
  }
}
