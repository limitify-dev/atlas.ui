/**
 * POST /api/auth/login
 *
 * Proxies credentials to the Atlas API, receives tokens + user,
 * then stores them in httpOnly cookies so the browser never touches the tokens.
 *
 * Body: { email: string; password: string }
 * Returns: { user: AuthUser }  (tokens are in cookies, not exposed to JS)
 */

import { NextRequest, NextResponse } from 'next/server';
import { setTokenCookies } from '@/lib/tokens';
import type { AuthResponse, LoginRequest } from '@/types/auth';

const API_URL = process.env.API_URL ?? 'http://localhost:6674';

export async function POST(req: NextRequest) {
  let body: LoginRequest;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid request body.' }, { status: 400 });
  }

  if (!body.identifier || !body.password) {
    return NextResponse.json(
      { message: 'Username/email and password are required.' },
      { status: 400 },
    );
  }

  // Forward to the Atlas API — field name must be `identifier` (username or email)
  let apiRes: Response;
  try {
    apiRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: body.identifier, password: body.password }),
    });
  } catch {
    return NextResponse.json(
      { message: 'Could not reach the authentication server. Try again.' },
      { status: 503 },
    );
  }

  const payload = await apiRes.json();

  if (!apiRes.ok) {
    const message =
      Array.isArray(payload?.message)
        ? payload.message.join(', ')
        : (payload?.message ?? 'Invalid credentials.');
    return NextResponse.json({ message }, { status: apiRes.status });
  }

  const { accessToken, refreshToken, user } = payload as AuthResponse;

  // Store tokens in httpOnly cookies
  await setTokenCookies(accessToken, refreshToken, user);

  // Return only the user — tokens stay server-side
  return NextResponse.json({ user }, { status: 200 });
}
