/** Role codes the backend returns in AuthUserDto.roles (docs/public/index.md, "Authentication and sessions"). */
export type AuthRoleCode = 'ADMIN' | 'EMPLOYEE' | 'CLIENT';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  /** Ordered ADMIN, EMPLOYEE, CLIENT; may be empty. */
  roles: AuthRoleCode[];
  profilePictureUrl: string | null;
  /** Always false today; kept so a temporary-password flow can be added without a contract change. */
  mustChangePassword: boolean;
}

export interface AuthSession {
  accessToken: string;
  tokenType: 'Bearer';
  /** Seconds until the access token expires. */
  expiresIn: number;
  user: AuthUser;
}

export interface PasswordPolicy {
  minLength: number;
  maxLength: number;
  /** bcrypt limit: the password's UTF-8 encoding must not exceed this many bytes. */
  maxBytes: number;
  requireLowercase: boolean;
  requireUppercase: boolean;
  requireDigit: boolean;
  requireSymbol: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
  confirmNewPassword: string;
}

/** Session state of this browser tab. */
export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

/** Why a session ended; drives the message on the sign-in page. */
export type SessionEndReason = 'logout' | 'expired' | 'other-tab' | 'password-changed';
