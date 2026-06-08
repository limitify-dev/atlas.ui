/**
 * Token helpers — server-side only.
 *
 * Tokens are stored in httpOnly cookies so JavaScript on the page
 * can never read or steal them.  All cookie mutations go through
 * Next.js Route Handlers (src/app/api/auth/*) which call these helpers.
 */

import { cookies } from 'next/headers';
import type { AuthUser } from '@/types/auth';

/* ─── Cookie names ───────────────────────────────────────────── */

export const COOKIE = {
  ACCESS:  'atlas_access',
  REFRESH: 'atlas_refresh',
  USER:    'atlas_user',      // JSON-serialised AuthUser (non-sensitive)
} as const;

/* ─── Shared cookie options ──────────────────────────────────── */

const BASE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

/* ─── Write tokens after login / refresh ────────────────────── */

export async function setTokenCookies(
  accessToken: string,
  refreshToken: string,
  user: AuthUser,
) {
  const jar = await cookies();

  jar.set(COOKIE.ACCESS, accessToken, {
    ...BASE_OPTS,
    // Access token: short-lived — expire the cookie slightly earlier
    maxAge: 14 * 60, // 14 minutes (server issues 15-minute tokens)
  });

  jar.set(COOKIE.REFRESH, refreshToken, {
    ...BASE_OPTS,
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });

  // User profile stored without httpOnly so the client can read name/role
  jar.set(COOKIE.USER, JSON.stringify(user), {
    ...BASE_OPTS,
    httpOnly: false,
    maxAge: 7 * 24 * 60 * 60,
  });
}

/* ─── Clear all tokens on logout ────────────────────────────── */

export async function clearTokenCookies() {
  const jar = await cookies();
  jar.delete(COOKIE.ACCESS);
  jar.delete(COOKIE.REFRESH);
  jar.delete(COOKIE.USER);
}

/* ─── Read helpers (server components / middleware) ──────────── */

export async function getAccessToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(COOKIE.ACCESS)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(COOKIE.REFRESH)?.value;
}

export async function getServerUser(): Promise<AuthUser | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE.USER)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}
