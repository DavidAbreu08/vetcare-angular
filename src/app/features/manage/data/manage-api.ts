import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, expectNoContent, unwrapResult } from '../../../core/http/api-envelope';
import { API_BASE_URL } from '../../../core/http/api-url';
import { CatalogItem, mapList, toCatalogItem } from '../../../shared/read';
import { Availability } from '../../../shared/reservation';
import {
  Employee,
  EmployeeInput,
  ManagedService,
  PendingReservation,
  Person,
  ServiceInput,
  toEmployee,
  toManagedService,
  toPerson,
  toQualifiedIds,
} from './manage.models';

/** Largest page the API allows. */
const PAGE = 100;

type Query = Record<string, string | number>;

/** One method per API operation used by the management area. Writes return nothing: screens read the list again. */
@Injectable({ providedIn: 'root' })
export class ManageApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  services(): Observable<ManagedService[]> {
    return this.list('/services', toManagedService);
  }

  createService(code: string, input: ServiceInput): Observable<void> {
    return this.write('POST', '/services', { ...input, code });
  }

  updateService(id: string, changes: Partial<ServiceInput & { isActive: boolean }>): Observable<void> {
    return this.write('PATCH', `/services/${id}`, changes);
  }

  /** Who is qualified for a service and takes appointments, free or not. */
  serviceEmployees(id: string): Observable<Person[]> {
    return this.get<unknown>(`/services/${id}/employees`).pipe(map((raw) => mapList(raw, toPerson)));
  }

  species(): Observable<CatalogItem[]> {
    return this.list('/species', toCatalogItem);
  }

  createSpecies(name: string): Observable<void> {
    return this.write('POST', '/species', { name });
  }

  deleteSpecies(id: string): Observable<void> {
    return this.write('DELETE', `/species/${id}`);
  }

  breeds(speciesId: string): Observable<CatalogItem[]> {
    return this.list('/breeds', toCatalogItem, { speciesId });
  }

  createBreed(speciesId: string, name: string): Observable<void> {
    return this.write('POST', '/breeds', { speciesId, name });
  }

  deleteBreed(id: string): Observable<void> {
    return this.write('DELETE', `/breeds/${id}`);
  }

  employees(): Observable<Employee[]> {
    return this.list('/employees', toEmployee);
  }

  /** Creates the account too; the API emails the person a link to set the password. */
  createEmployee(user: EmployeeInput): Observable<void> {
    return this.write('POST', '/employees', { user, isAvailableForBookings: true });
  }

  setBookable(id: string, isAvailableForBookings: boolean): Observable<void> {
    return this.write('PATCH', `/employees/${id}`, { isAvailableForBookings });
  }

  qualifiedIds(employeeId: string, known: ReadonlySet<string>): Observable<string[]> {
    return this.get<unknown>(`/employees/${employeeId}/services`).pipe(map((raw) => toQualifiedIds(raw, known)));
  }

  setQualifiedIds(employeeId: string, serviceIds: string[]): Observable<void> {
    return this.write('PUT', `/employees/${employeeId}/services`, { serviceIds });
  }

  pendingReservations(from: string): Observable<PendingReservation[]> {
    return this.get<PendingReservation[]>('/reservations', { status: 'PENDING', from, take: PAGE });
  }

  availability(date: string, serviceId: string): Observable<Availability> {
    return this.get<Availability>('/availability', { date, serviceId });
  }

  assign(reservationId: string, employeeId: string): Observable<void> {
    return this.write('PATCH', `/reservations/${reservationId}/employee`, { employeeId });
  }

  confirm(reservationId: string): Observable<void> {
    return this.write('POST', `/reservations/${reservationId}/confirm`, {});
  }

  private get<T>(path: string, query: Query = {}): Observable<T> {
    const params = new HttpParams({ fromObject: query });
    return this.http.get<ApiEnvelope<T>>(this.base + path, { params }).pipe(unwrapResult());
  }

  private list<T>(path: string, read: (item: unknown) => T | null, query: Query = {}): Observable<T[]> {
    return this.get<unknown>(path, { take: PAGE, ...query }).pipe(map((raw) => mapList(raw, read)));
  }

  private write(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: object): Observable<void> {
    return this.http.request<unknown>(method, this.base + path, { body }).pipe(expectNoContent());
  }
}
