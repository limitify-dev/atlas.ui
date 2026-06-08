/**
 * POST /api/auth/logout
 *
 * Clears all auth cookies and optionally revokes the refresh token
 * on the Atlas API so it cannot be reused.
 */

import { NextResponse } from 'next/server';
import { getAccessToken, getRefreshToken, clearTokenCookies } from '@/lib/tokens';

const API_URL = process.env.API_URL ?? 'http://localhost:6674';

export async function POST() {
  const [accessToken, refreshToken] = await Promise.all([
    getAccessToken(),
    getRefreshToken(),
  ]);

  // Best-effort revocation — don't fail the logout if the API is unreachable
  if (accessToken) {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: refreshToken ? JSON.stringify({ refreshToken }) : undefined,
      });
    } catch {
      // Silently swallow — we still clear the cookies below
    }
  }

  await clearTokenCookies();

  return NextResponse.json({ ok: true }, { status: 200 });
}
