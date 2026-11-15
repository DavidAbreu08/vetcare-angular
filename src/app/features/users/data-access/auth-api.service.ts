import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { LoginInterface } from '../models/auth.model';
import { RegisterInterface } from '../models/auth.model';
import { ForgotPasswordInterface } from '../models/auth.model';
import { ResetPasswordInterface } from '../models/auth.model';
import { HttpResponse } from '../../../core/interfaces/http-response.interface';
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly url = environment.api.url;
  constructor(private readonly http: HttpClient) {}
  login(dto: LoginInterface) {
    return this.http.post<{ token: string }>(this.url + '/auth/login', dto);
  }
  register(dto: RegisterInterface) {
    return this.http.post<HttpResponse>(this.url + '/users', dto);
  }
  checkEmail(email: string) {
    return this.http.get<boolean>(this.url + '/users/check-email', {
      params: { email },
    });
  }
  forgot(dto: ForgotPasswordInterface) {
    return this.http.post<HttpResponse>(
      this.url + '/auth/forgot-password',
      dto,
    );
  }
  reset(dto: ResetPasswordInterface) {
    return this.http.put<HttpResponse>(this.url + '/auth/reset-password', {
      resetToken: dto.token,
      newPassword: dto.newPassword,
      confirmNewPassword: dto.confirmNewPassword,
    });
  }
}
