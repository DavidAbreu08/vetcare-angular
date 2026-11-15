import { Injectable } from '@angular/core';
import { EMPTY, of, switchMap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { AuthService } from '../../modules/auth/auth.service';
import { UsersApiService } from '../../features/users/data-access/users-api.service';
import {
  CreateUserRequest,
  UpdateEmployeeRequest,
  UpdateUserRequest,
} from '../../features/users/models/user.model';
/** Compatibility application facade; HTTP details live in features/users/data-access. */
@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(
    private readonly api: UsersApiService,
    private readonly auth: AuthService,
  ) {}
  get userInfo() {
    return this.auth.currentUser;
  }
  getDecodedPayload(token: string) {
    try {
      return jwtDecode(token);
    } catch {
      return null;
    }
  }
  getUserProfile() {
    return this.auth.isLoggedIn() ? this.auth.getProfile() : EMPTY;
  }
  getRole() {
    return this.auth.currentUser?.role ?? null;
  }
  getAllClients() {
    return this.api.clients();
  }
  getAllEmployees() {
    return this.api.employees();
  }
  createEmployee(dto: CreateUserRequest) {
    return this.api.createEmployee(dto);
  }
  createClient(dto: CreateUserRequest) {
    return this.api.createClient(dto);
  }
  updateUser(id: string, dto: UpdateUserRequest) {
    return this.api
      .update(id, dto)
      .pipe(
        switchMap((response) =>
          id === this.auth.currentUser?.id
            ? this.auth.getProfile(true)
            : of(response),
        ),
      );
  }
  updateEmployee(id: string, dto: UpdateEmployeeRequest) {
    return this.api.updateEmployee(id, dto);
  }
  deleteUser(id: string) {
    return this.api.delete(id);
  }
}
