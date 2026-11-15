export interface LoginInterface {
  email: string;
  password: string;
}
export interface RegisterInterface {
  name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordInterface {
  email: string;
}
export interface ResetPasswordInterface {
  token: string;
  newPassword: string;
  confirmNewPassword: string;
}
export interface LoginResponse {
  token: string;
}
