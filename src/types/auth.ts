/* ─── Roles & user types ─────────────────────────────────────
   Mirror the enums from the Atlas API (Prisma schema).
─────────────────────────────────────────────────────────────── */

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'TEACHER' | 'STAFF';

export type UserType = 'TEACHER' | 'STAFF';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';

/* ─── User object returned by the API ───────────────────────── */

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  username: string;
  phone?: string | null;
  avatar?: string | null;
  role: Role;
  userType: UserType;
  status: UserStatus;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  /** Only present for STAFF users — their sub-role (e.g. "academic", "finance") */
  staffRole?: string | null;
  // Tenant metadata embedded in the JWT / login response
  schoolName?: string | null;
  schoolLogo?: string | null;
  brandColor?: string | null;
  timezone?: string | null;
}

/* ─── Login request / response ──────────────────────────────── */

export interface LoginRequest {
  /** Username or email address */
  identifier: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/* ─── API error shape ───────────────────────────────────────── */

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}
