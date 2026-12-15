import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, unwrapResult } from '../../../core/http/api-envelope';
import { InvalidResponseError } from '../../../core/http/api-error';
import { API_BASE_URL } from '../../../core/http/api-url';
import { Availability, Reservation } from '../../../shared/reservation';
import { CatalogItem, mapList, toCatalogItem } from '../../../shared/read';
import { Animal, ClinicHours, CreateAnimal, CreateReservation, ServiceItem, toAnimal, toServiceItem } from './tutor.models';

/** Largest page the API allows. A tutor is not expected to reach it. */
const PAGE = 100;

type Query = Record<string, string | number>;

/** One method per API operation used by the Tutor Portal. */
@Injectable({ providedIn: 'root' })
export class TutorApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  private get<T>(path: string, query: Query = {}): Observable<T> {
    const params = new HttpParams({ fromObject: query });
    return this.http.get<ApiEnvelope<T>>(this.base + path, { params }).pipe(unwrapResult());
  }

  private post<T>(path: string, body: object): Observable<T> {
    return this.http.post<ApiEnvelope<T>>(this.base + path, body).pipe(unwrapResult());
  }

  /** ownerId keeps the portal personal for people who are also staff and could read every animal. */
  animals(ownerId: string): Observable<Animal[]> {
    return this.get<unknown>('/animal', { ownerId, take: PAGE }).pipe(map((raw) => mapList(raw, toAnimal)));
  }

  animal(id: string): Observable<Animal> {
    return this.get<unknown>(`/animal/${encodeURIComponent(id)}`).pipe(map(requireAnimal));
  }

  createAnimal(body: CreateAnimal): Observable<Animal> {
    return this.post<unknown>('/animal', body).pipe(map(requireAnimal));
  }

  species(): Observable<CatalogItem[]> {
    return this.get<unknown>('/species', { take: PAGE }).pipe(map((raw) => mapList(raw, toCatalogItem)));
  }

  breeds(speciesId: string): Observable<CatalogItem[]> {
    return this.get<unknown>('/breeds', { speciesId, take: PAGE }).pipe(map((raw) => mapList(raw, toCatalogItem)));
  }

  services(): Observable<ServiceItem[]> {
    return this.get<unknown>('/services', { take: PAGE }).pipe(map((raw) => mapList(raw, toServiceItem)));
  }

  clinicHours(): Observable<ClinicHours> {
    return this.get<ClinicHours>('/clinic/hours');
  }

  availability(date: string, serviceId: string): Observable<Availability> {
    return this.get<Availability>('/availability', { date, serviceId });
  }

  reservations(clientId: string, range: { from?: string; to?: string }): Observable<Reservation[]> {
    return this.get<Reservation[]>('/reservations', { clientId, take: PAGE, ...range });
  }

  reservation(id: string): Observable<Reservation> {
    return this.get<Reservation>(`/reservations/${encodeURIComponent(id)}`);
  }

  createReservation(body: CreateReservation): Observable<Reservation> {
    return this.post<Reservation>('/reservations', body);
  }

  cancelReservation(id: string): Observable<Reservation> {
    return this.post<Reservation>(`/reservations/${encodeURIComponent(id)}/cancel`, {});
  }
}

function requireAnimal(raw: unknown): Animal {
  const animal = toAnimal(raw);
  if (!animal) throw new InvalidResponseError('Invalid animal response');
  return animal;
}
