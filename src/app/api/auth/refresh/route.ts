/**
 * POST /api/auth/refresh
 *
 * Called automatically by the API client on a 401 response.
 * Reads the httpOnly refresh token cookie, sends it to the Atlas API,
 * and if valid rotates both tokens in the cookies.
 *
 * Returns 200 on success, 401 on failure (client should redirect to /login).
 */

import { NextResponse } from 'next/server';
import { getRefreshToken, setTokenCookies, clearTokenCookies } from '@/lib/tokens';
import type { AuthResponse } from '@/types/auth';

const API_URL = process.env.API_URL ?? 'http://localhost:6674';

export async function POST() {
  const refreshToken = await getRefreshToken();

  if (!refreshToken) {
    return NextResponse.json({ message: 'No refresh token.' }, { status: 401 });
  }

  let apiRes: Response;
  try {
    apiRes = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    return NextResponse.json({ message: 'Auth server unreachable.' }, { status: 503 });
  }

  if (!apiRes.ok) {
    // Only a definitive rejection means the session is truly dead. A transient
    // backend failure (5xx) — or losing a refresh-token rotation race — must
    // NOT wipe an otherwise-valid session, or the user gets logged out over a
    // momentary blip. Clear cookies only on 401/403; surface everything else
    // as a retryable 503 with cookies intact.
    if (apiRes.status === 401 || apiRes.status === 403) {
      await clearTokenCookies();
      return NextResponse.json({ message: 'Session expired.' }, { status: 401 });
    }
    return NextResponse.json(
      { message: 'Refresh temporarily unavailable.' },
      { status: 503 },
    );
  }

  const payload = await apiRes.json() as AuthResponse;
  await setTokenCookies(payload.accessToken, payload.refreshToken, payload.user);

  return NextResponse.json({ ok: true }, { status: 200 });
}
