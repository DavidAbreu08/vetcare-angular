export enum UserRole {
  Admin = '97',
  Employee = '98',
  Client = '99',
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  nif?: number | null;
  dateBirth?: string | null;
  profilePicture?: string | null;
  function?: string;
  workLoad?: string;
  createdAt?: string;
  isActive?: boolean;
}
export interface UpdateUserRequest {
  name?: string;
  phone?: string;
  nif?: number;
  dateBirth?: string;
  profilePicture?: string;
}
export interface CreateUserRequest extends UpdateUserRequest {
  name: string;
  email: string;
  password?: string;
  function?: string;
  workLoad?: string;
}
export interface UpdateEmployeeRequest extends UpdateUserRequest {
  email?: string;
  function?: string;
  workLoad?: string;
  isActive?: boolean;
}
