import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy for Atlas API requests — forwards the auth cookie as a Bearer token.
 *
 * Content-type aware:
 *  - JSON requests/responses are forwarded as-is.
 *  - Non-JSON request bodies (e.g. multipart/form-data file uploads) are
 *    streamed through with their original Content-Type (boundary preserved).
 *  - Non-JSON responses (e.g. xlsx template downloads) are passed through as
 *    binary with their Content-Type and Content-Disposition.
 */

const BACKEND_URL = process.env.API_URL || 'http://localhost:6674';

async function proxy(
  req: NextRequest,
  pathArray: string[],
  method: string,
): Promise<NextResponse> {
  const path = pathArray.join('/');
  const token = req.cookies.get('atlas_access')?.value;
  const url = new URL(`/${path}` + req.nextUrl.search, BACKEND_URL);

  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Forward conditional-request validators so the backend can answer with a
  // cheap `304 Not Modified` when the browser already has a fresh copy.
  const ifNoneMatch = req.headers.get('if-none-match');
  if (ifNoneMatch) headers['If-None-Match'] = ifNoneMatch;
  const ifModifiedSince = req.headers.get('if-modified-since');
  if (ifModifiedSince) headers['If-Modified-Since'] = ifModifiedSince;

  let body: BodyInit | undefined;
  if (method !== 'GET' && method !== 'DELETE') {
    const incomingCT = req.headers.get('content-type') || '';
    if (incomingCT.includes('application/json')) {
      const text = await req.text();
      if (text) {
        headers['Content-Type'] = 'application/json';
        body = text;
      }
    } else if (incomingCT) {
      // multipart / binary — forward raw bytes, keep the original Content-Type
      headers['Content-Type'] = incomingCT;
      body = await req.arrayBuffer();
    }
  }

  try {
    const backendRes = await fetch(url.toString(), { method, headers, body });
    const resCT = backendRes.headers.get('content-type') || '';

    // Preserve caching/validation headers so the browser can cache responses
    // and revalidate them cheaply (ETag → 304). Without this passthrough the
    // proxy would strip them and defeat HTTP caching entirely.
    const forwardCacheHeaders = (target: Record<string, string>) => {
      for (const name of [
        'cache-control',
        'etag',
        'last-modified',
        'vary',
      ]) {
        const value = backendRes.headers.get(name);
        if (value) target[name] = value;
      }
    };

    // 304 Not Modified — no body; just echo the validators so the browser
    // keeps serving its cached copy.
    if (backendRes.status === 304) {
      const notModifiedHeaders: Record<string, string> = {};
      forwardCacheHeaders(notModifiedHeaders);
      return new NextResponse(null, { status: 304, headers: notModifiedHeaders });
    }

    // JSON (or empty) responses
    if (resCT.includes('application/json') || resCT === '') {
      const text = await backendRes.text();
      const jsonHeaders: Record<string, string> = {
        'content-type': 'application/json',
      };
      forwardCacheHeaders(jsonHeaders);
      return new NextResponse(text || null, {
        status: backendRes.status,
        headers: jsonHeaders,
      });
    }

    // Binary / other passthrough (e.g. xlsx downloads)
    const buf = await backendRes.arrayBuffer();
    const passHeaders: Record<string, string> = { 'content-type': resCT };
    const cd = backendRes.headers.get('content-disposition');
    if (cd) passHeaders['content-disposition'] = cd;
    forwardCacheHeaders(passHeaders);
    return new NextResponse(buf, { status: backendRes.status, headers: passHeaders });
  } catch (error) {
    console.error('[Proxy Error]', method, url.toString(), error);
    return NextResponse.json({ message: 'Proxy error' }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, (await ctx.params).path, 'GET');
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, (await ctx.params).path, 'POST');
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, (await ctx.params).path, 'PUT');
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, (await ctx.params).path, 'PATCH');
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, (await ctx.params).path, 'DELETE');
}
