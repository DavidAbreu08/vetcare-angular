import { HttpResponse } from '../../../core/interfaces/http-response.interface';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import {
  User,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateEmployeeRequest,
} from '../models/user.model';
/** HTTP transport only. Session state and presentation transformations belong to consumers. */
@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly url = environment.api.url;
  constructor(private readonly http: HttpClient) {}
  profile() {
    return this.http.get<User>(this.url + '/auth/me');
  }
  clients() {
    return this.http.get<User[]>(this.url + '/users/clients');
  }
  employees() {
    return this.http.get<User[]>(this.url + '/auth/employees');
  }
  createEmployee(dto: CreateUserRequest) {
    return this.http.post<HttpResponse>(this.url + '/users/employees', dto);
  }
  createClient(dto: CreateUserRequest) {
    return this.http.post<HttpResponse>(
      this.url + '/users/create-clients',
      dto,
    );
  }
  update(id: string, dto: UpdateUserRequest) {
    return this.http.patch<HttpResponse>(this.url + '/users/' + id, dto);
  }
  updateEmployee(id: string, dto: UpdateEmployeeRequest) {
    return this.http.patch<HttpResponse>(
      this.url + '/users/employee/' + id,
      dto,
    );
  }
  delete(id: string) {
    return this.http.delete<unknown>(this.url + '/users/' + id);
  }
}
