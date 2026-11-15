import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  ClinicHours,
  ConfirmReservationRequest,
  CreateReservationRequest,
  Reservation,
  UpdateReservationRequest,
} from '../models/reservation.model';
import { User } from '../../users/models/user.model';
@Injectable({ providedIn: 'root' })
export class ReservationsApiService {
  private readonly url = environment.api.url + '/reservation';
  constructor(private readonly http: HttpClient) {}
  all() {
    return this.http.get<Reservation[]>(this.url + '/all');
  }
  client() {
    return this.http.get<Reservation[]>(this.url + '/client');
  }
  employee() {
    return this.http.get<Reservation[]>(this.url + '/employee');
  }
  byEmployeeAndDate(id: string, date: string) {
    return this.http.get<Reservation[]>(this.url + '/' + id + '/' + date);
  }
  create(dto: CreateReservationRequest) {
    return this.http.post<Reservation>(this.url + '/create', dto);
  }
  update(id: string, dto: UpdateReservationRequest) {
    return this.http.patch<Reservation>(this.url + '/update-status/' + id, dto);
  }
  confirmPending(id: string, dto: ConfirmReservationRequest) {
    return this.http.patch<Reservation>(
      this.url + '/' + id + '/confirm-pending',
      dto,
    );
  }
  confirmRescheduled(id: string, dto: ConfirmReservationRequest) {
    return this.http.patch<Reservation>(
      this.url + '/' + id + '/confirm-rescheduled',
      dto,
    );
  }
  rejectRescheduled(id: string, note?: string) {
    return this.http.patch<Reservation>(
      this.url + '/' + id + '/reject-rescheduled',
      { note },
    );
  }
  clinicHours() {
    return this.http.get<ClinicHours>(environment.api.url + '/clinic/hours');
  }
  availableEmployees(date: string) {
    return this.http.get<User[]>(
      environment.api.url + '/users/available/' + date,
    );
  }
}
