/**
 * Atlas API client
 *
 * Works in both the browser and on the server (Route Handlers / Server Components).
 *
 * On the browser:
 *   - Reads the access token from the `atlas_access` cookie via the
 *     /api/auth/token Route Handler (cookies are httpOnly, so JS can't read them directly).
 *   - On a 401 it calls /api/auth/refresh (our own Route Handler) which
 *     silently rotates the tokens, then retries the original request once.
 *   - On a failed refresh it redirects to /login.
 *
 * On the server:
 *   - Pass the access token explicitly via `options.token` so Route Handlers
 *     can forward requests with the caller's credentials.
 */

const API_BASE =
  typeof window === 'undefined'
    ? (process.env.API_URL ?? 'http://localhost:6674')          // server
    : (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:6674'); // browser

/* ─── Types ──────────────────────────────────────────────────── */

export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
  total?: number;
  page?: number;
  limit?: number;
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Skip the 401 → refresh → retry cycle (used internally by the refresh call) */
  skipRefresh?: boolean;
  /** Provide a token explicitly (server-side usage) */
  token?: string;
  /** Query params appended to the URL */
  params?: Record<string, string | number | boolean | undefined | null>;
}

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/* ─── URL builder ────────────────────────────────────────────── */

function buildUrl(path: string, params?: ApiFetchOptions['params']): string {
  const url = new URL(path, API_BASE);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

/* ─── Token cache (browser only) ────────────────────────────── */
// Avoids calling /api/auth/token on every single request.
// Cached for 12 minutes (access token TTL is 15 min; we refresh 3 min early).

let _cachedToken: string | null = null;
let _tokenCachedAt = 0;
const TOKEN_CACHE_MS = 12 * 60 * 1000; // 12 minutes

async function getBrowserToken(): Promise<string | null> {
  const now = Date.now();
  if (_cachedToken && now - _tokenCachedAt < TOKEN_CACHE_MS) {
    return _cachedToken;
  }
  try {
    const res = await fetch('/api/auth/token');
    if (!res.ok) { _cachedToken = null; return null; }
    const { token } = await res.json();
    _cachedToken = token ?? null;
    _tokenCachedAt = now;
    return _cachedToken;
  } catch {
    _cachedToken = null;
    return null;
  }
}

/** Call this after logout or token refresh so the next request re-fetches. */
export function invalidateTokenCache() {
  _cachedToken = null;
  _tokenCachedAt = 0;
}

/* ─── Core fetch ─────────────────────────────────────────────── */

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponse<T>> {
  const { body, skipRefresh, token: explicitToken, params, ...rest } = options;

  // Resolve the bearer token
  const token =
    explicitToken ??
    (typeof window !== 'undefined' ? await getBrowserToken() : null);

  const headers = new Headers(rest.headers);
  if (!headers.has('Content-Type') && body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(buildUrl(path, params), {
    ...rest,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // ── 401: try refresh, then retry once ──────────────────────
  if (response.status === 401 && !skipRefresh && typeof window !== 'undefined') {
    invalidateTokenCache();
    const refreshed = await fetch('/api/auth/refresh', { method: 'POST' });

    if (!refreshed.ok) {
      window.location.href = '/login';
      throw new ApiError(401, 'Session expired. Please sign in again.');
    }

    // Retry — the Route Handler has updated the cookie; cache will re-fetch
    return apiFetch<T>(path, { ...options, skipRefresh: true });
  }

  // ── Parse response ──────────────────────────────────────────
  let data: unknown;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorBody = data as Record<string, unknown>;
    const message =
      (Array.isArray(errorBody?.message)
        ? (errorBody.message as string[]).join(', ')
        : (errorBody?.message as string)) ?? response.statusText;
    throw new ApiError(response.status, message, data);
  }

  // Normalise the Atlas API envelope: { data, total, page, limit } or raw value
  const envelope = data as Record<string, unknown>;
  if (envelope && typeof envelope === 'object' && 'data' in envelope) {
    return {
      data: envelope.data as T,
      message: envelope.message as string | undefined,
      total: envelope.total as number | undefined,
      page: envelope.page as number | undefined,
      limit: envelope.limit as number | undefined,
    };
  }

  return { data: data as T };
}

/* ─── Convenience methods ────────────────────────────────────── */

export const api = {
  get<T>(path: string, params?: ApiFetchOptions['params'], opts?: ApiFetchOptions) {
    return apiFetch<T>(path, { method: 'GET', params, ...opts });
  },

  post<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    return apiFetch<T>(path, { method: 'POST', body, ...opts });
  },

  patch<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    return apiFetch<T>(path, { method: 'PATCH', body, ...opts });
  },

  put<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    return apiFetch<T>(path, { method: 'PUT', body, ...opts });
  },

  delete<T>(path: string, opts?: ApiFetchOptions) {
    return apiFetch<T>(path, { method: 'DELETE', ...opts });
  },
};
