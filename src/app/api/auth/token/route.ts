/**
 * GET /api/auth/token
 *
 * Read-only endpoint used by the browser-side API client to obtain
 * the current access token so it can attach it as a Bearer header.
 *
 * Because the access cookie is httpOnly the page JS can't read it directly —
 * this Route Handler bridges that gap while keeping the token server-side.
 */

import { NextResponse } from 'next/server';
import { getAccessToken } from '@/lib/tokens';

export async function GET() {
  const token = await getAccessToken();

  if (!token) {
    return NextResponse.json({ token: null }, { status: 200 });
  }

  return NextResponse.json({ token }, { status: 200 });
}
