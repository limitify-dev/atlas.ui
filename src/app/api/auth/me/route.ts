/**
 * GET /api/auth/me
 *
 * Proxies GET /auth/profile to the Atlas API using the stored access token.
 * Used by the AuthContext on mount to verify the session is still valid
 * and to get a fresh copy of the user object.
 */

import { NextResponse } from 'next/server';
import { getAccessToken, clearTokenCookies } from '@/lib/tokens';
import type { AuthUser } from '@/types/auth';

const API_URL = process.env.API_URL ?? 'http://localhost:6674';

export async function GET() {
  const token = await getAccessToken();

  if (!token) {
    return NextResponse.json({ message: 'Not authenticated.' }, { status: 401 });
  }

  let apiRes: Response;
  try {
    apiRes = await fetch(`${API_URL}/auth/profile`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ message: 'Auth server unreachable.' }, { status: 503 });
  }

  if (!apiRes.ok) {
    if (apiRes.status === 401) {
      await clearTokenCookies();
    }
    return NextResponse.json({ message: 'Session invalid.' }, { status: apiRes.status });
  }

  const payload = await apiRes.json();
  // Normalise: Atlas API may return { data: user } or the user directly
  const user: AuthUser = payload?.data ?? payload;

  return NextResponse.json({ user }, { status: 200 });
}
