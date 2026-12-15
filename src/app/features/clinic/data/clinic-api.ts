import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiEnvelope, unwrapResult } from '../../../core/http/api-envelope';
import { InvalidResponseError } from '../../../core/http/api-error';
import { API_BASE_URL } from '../../../core/http/api-url';
import { ClinicReservation } from './clinic.models';

/** Largest page the API allows; far above what one professional sees in a day. */
const PAGE = 100;

/** One method per API operation used by the clinic area. */
@Injectable({ providedIn: 'root' })
export class ClinicApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  /** Profile id of the signed-in employee. The contract has no schema for this response, so only the id is read. */
  myEmployeeId(): Observable<string> {
    return this.http.get<ApiEnvelope<{ id?: unknown } | null>>(`${this.base}/employees/me`).pipe(
      unwrapResult(),
      map((profile) => {
        if (typeof profile?.id !== 'string') throw new InvalidResponseError('Invalid employee profile');
        return profile.id;
      }),
    );
  }

  /** employeeId leaves out the appointments the employee booked as a tutor. */
  reservations(employeeId: string, range: { from: string; to: string }): Observable<ClinicReservation[]> {
    const params = new HttpParams({ fromObject: { employeeId, take: PAGE, ...range } });
    return this.http.get<ApiEnvelope<ClinicReservation[]>>(`${this.base}/reservations`, { params }).pipe(unwrapResult());
  }

  reservation(id: string): Observable<ClinicReservation> {
    return this.http.get<ApiEnvelope<ClinicReservation>>(this.path(id)).pipe(unwrapResult());
  }

  confirm(id: string): Observable<ClinicReservation> {
    return this.http.post<ApiEnvelope<ClinicReservation>>(`${this.path(id)}/confirm`, {}).pipe(unwrapResult());
  }

  noShow(id: string): Observable<ClinicReservation> {
    return this.http.post<ApiEnvelope<ClinicReservation>>(`${this.path(id)}/no-show`, {}).pipe(unwrapResult());
  }

  private path(id: string): string {
    return `${this.base}/reservations/${encodeURIComponent(id)}`;
  }
}
