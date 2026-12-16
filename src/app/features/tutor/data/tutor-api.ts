import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiEnvelope, expectNoContent, unwrapResult } from '../../../core/http/api-envelope';
import { API_BASE_URL } from '../../../core/http/api-url';
import { Availability, Reservation } from '../../../shared/reservation';
import { CatalogItem } from '../../../shared/read';
import { Animal, AnimalInput, ClinicHours, CreateReservation, Measurement, ServiceItem, Visit } from './tutor.models';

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
    return this.get('/animal', { ownerId, take: PAGE });
  }

  animal(id: string): Observable<Animal> {
    return this.get(this.animalPath(id));
  }

  createAnimal(body: AnimalInput & { ownerId: string }): Observable<Animal> {
    return this.post('/animal', body);
  }

  /** Only what changed: the rest keeps whatever the clinic may have written meanwhile. */
  updateAnimal(id: string, changes: Partial<AnimalInput>): Observable<Animal> {
    return this.http.patch<ApiEnvelope<Animal>>(this.base + this.animalPath(id), changes).pipe(unwrapResult());
  }

  /** Ends a secondary tutorship. 409 when that person has open reservations and `moveReservations` is false. */
  removeTutor(animalId: string, userId: string, moveReservations: boolean): Observable<void> {
    return this.http
      .delete(`${this.base}${this.animalPath(animalId)}/owners/${encodeURIComponent(userId)}`, {
        params: { transferFutureReservations: moveReservations },
      })
      .pipe(expectNoContent());
  }

  /** Most recently recorded first. */
  measurements(animalId: string): Observable<Measurement[]> {
    return this.get('/animal-measurements', { animalId, take: PAGE });
  }

  /** Most recent first. */
  visits(animalId: string): Observable<Visit[]> {
    return this.get('/clinical-visits', { animalId, take: PAGE });
  }

  species(): Observable<CatalogItem[]> {
    return this.get('/species', { take: PAGE });
  }

  breeds(speciesId: string): Observable<CatalogItem[]> {
    return this.get('/breeds', { speciesId, take: PAGE });
  }

  services(): Observable<ServiceItem[]> {
    return this.get('/services', { take: PAGE });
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

  private animalPath(id: string): string {
    return `/animal/${encodeURIComponent(id)}`;
  }
}
