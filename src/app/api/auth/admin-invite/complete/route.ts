import { NextRequest, NextResponse } from 'next/server';
import { setTokenCookies } from '@/lib/tokens';
import type { AuthResponse } from '@/types/auth';

const API_URL = process.env.API_URL ?? 'http://localhost:6674';

export async function POST(req: NextRequest) {
  let body: { token: string; name: string; password: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: 'Invalid request body.' }, { status: 400 });
  }

  let apiRes: Response;
  try {
    apiRes = await fetch(`${API_URL}/auth/admin-invite/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return NextResponse.json({ message: 'Could not reach the authentication server.' }, { status: 503 });
  }

  const payload = await apiRes.json();

  if (!apiRes.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? 'Failed to complete setup.');
    return NextResponse.json({ message }, { status: apiRes.status });
  }

  if (payload?.pendingApproval) {
    return NextResponse.json(
      { pendingApproval: true, message: payload.message },
      { status: 200 },
    );
  }

  const { accessToken, refreshToken, user } = payload as AuthResponse;
  await setTokenCookies(accessToken, refreshToken, user);
  return NextResponse.json({ user }, { status: 200 });
}
