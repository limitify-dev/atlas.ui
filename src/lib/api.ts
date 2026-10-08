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
    ? (process.env.API_URL ?? 'http://localhost:6674') // server → direct
    : '/api/atlas'; // browser → proxied

/* ─── Types ──────────────────────────────────────────────────── */

export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
  total?: number;
  page?: number;
  limit?: number;
  meta?: Record<string, unknown>;
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Skip the 401 → refresh → retry cycle (used internally by the refresh call) */
  skipRefresh?: boolean;
  /** Provide a token explicitly (server-side usage) */
  token?: string;
  /** Query params appended to the URL */
  params?: Record<string, string | number | boolean | undefined | null>;
  /**
   * Bypass the api.ts in-memory result cache (used by React Query hooks that
   * own their own cache). Unlike `cache: 'no-store'`, this does NOT change the
   * Fetch cache mode, so the browser's HTTP cache + backend ETag/304
   * revalidation still apply.
   */
  skipClientCache?: boolean;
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
  // API_BASE is an absolute URL on the server ("http://localhost:6674")
  // and a relative path prefix on the browser ("/api/atlas").
  // We always concatenate so the prefix is never stripped by URL resolution.
  const full =
    typeof window !== 'undefined'
      ? new URL(`${API_BASE}${path}`, window.location.origin)
      : new URL(`${API_BASE}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) full.searchParams.set(k, String(v));
    });
  }
  return full.toString();
}

/* ─── Token cache (browser only) ────────────────────────────── */
// Avoids calling /api/auth/token on every single request.
// Cached for 12 minutes (access token TTL is 15 min; we refresh 3 min early).

let _cachedToken: string | null = null;
let _tokenCachedAt = 0;
const TOKEN_CACHE_MS = 12 * 60 * 1000; // 12 minutes

// A lightweight cache for legacy client components that call `api.get`
// directly instead of going through React Query. Besides retaining results
// across remounts, the in-flight map collapses identical requests fired by
// sibling components into a single network call.
const GET_CACHE_MS = 2 * 60 * 1000;
const _getCache = new Map<
  string,
  { expiresAt: number; value: ApiResponse<unknown> }
>();
const _getInFlight = new Map<string, Promise<ApiResponse<unknown>>>();

function getCacheKey(path: string, params?: ApiFetchOptions['params']): string {
  const entries = Object.entries(params ?? {})
    .filter(([, value]) => value !== undefined && value !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return `${path}?${new URLSearchParams(
    entries.map(([key, value]) => [key, String(value)]),
  ).toString()}`;
}

/**
 * Reduce a mutated path to its top-level resource namespace so a mutation
 * only invalidates GETs for the resource it actually touched.
 *   `/students/123/parents` → `/students`
 *   `/academics/assignments` → `/academics`
 * Over-invalidating within a namespace (refreshing every `/students*` list on
 * any student write) is intentional: it errs toward freshness, never toward
 * serving stale data. Only cross-resource *derived* views (e.g. `/dashboard`
 * stats built from many resources) aren't refreshed by a write to a different
 * namespace — those still self-refresh on their own 2-minute TTL.
 */
function resourceScope(path: string): string {
  const [firstSegment] = path.replace(/^\/+/, '').split('/');
  return `/${firstSegment}`;
}

/**
 * Drop cached GETs after a mutation.
 *  - `scope` omitted → clear everything (used on logout / token invalidation,
 *    where identity changed and nothing may be trusted).
 *  - `scope` given → clear only cache keys under that resource namespace,
 *    keeping every other resource's cache warm.
 */
export function invalidateApiGetCache(scope?: string) {
  if (!scope) {
    _getCache.clear();
    _getInFlight.clear();
    return;
  }
  for (const key of _getCache.keys()) {
    if (key.startsWith(scope)) _getCache.delete(key);
  }
  for (const key of _getInFlight.keys()) {
    if (key.startsWith(scope)) _getInFlight.delete(key);
  }
}

async function getBrowserToken(): Promise<string | null> {
  const now = Date.now();
  if (_cachedToken && now - _tokenCachedAt < TOKEN_CACHE_MS) {
    return _cachedToken;
  }
  try {
    const res = await fetch('/api/auth/token');
    if (!res.ok) {
      _cachedToken = null;
      return null;
    }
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
  invalidateApiGetCache();
}

/**
 * Outcome of a session refresh:
 *  - `refreshed`: new tokens issued, retry the original request.
 *  - `invalid`:   the refresh token itself is dead (401/403) → real logout.
 *  - `error`:     transient failure (5xx / network) → keep the session, the
 *                 caller should surface an error rather than logging out.
 */
export type RefreshResult = 'refreshed' | 'invalid' | 'error';

// Shared, single-flight token refresh. Many requests can 401 at once (a page
// that fires several calls in parallel), and the auth bootstrap can refresh at
// the same time. Without a single shared flight they'd each POST
// /api/auth/refresh, and with single-use refresh-token rotation the later ones
// present an already-rotated token, fail, and force a logout. Serialising means
// one refresh runs and every concurrent caller awaits the same result.
//
// Exported so AuthContext shares this exact flight instead of racing its own.
let _refreshInFlight: Promise<RefreshResult> | null = null;

export function refreshSession(): Promise<RefreshResult> {
  if (!_refreshInFlight) {
    _refreshInFlight = fetch('/api/auth/refresh', { method: 'POST' })
      .then((r): RefreshResult => {
        if (r.ok) return 'refreshed';
        // 401/403 → the refresh token is genuinely invalid/expired.
        if (r.status === 401 || r.status === 403) return 'invalid';
        // 5xx / anything else → transient; don't nuke a valid session.
        return 'error';
      })
      .catch((): RefreshResult => 'error')
      .finally(() => {
        _refreshInFlight = null;
      });
  }
  return _refreshInFlight;
}

/* ─── Core fetch ─────────────────────────────────────────────── */

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiResponse<T>> {
  const {
    body,
    skipRefresh,
    token: explicitToken,
    params,
    skipClientCache: _skipClientCache, // consumed by api.get; not a Fetch option
    ...rest
  } = options;

  // Resolve the bearer token
  const token =
    explicitToken ??
    (typeof window !== 'undefined' ? await getBrowserToken() : null);

  const isFormData =
    typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = new Headers(rest.headers);
  if (!headers.has('Content-Type') && body !== undefined && !isFormData) {
    // Let the browser set Content-Type automatically for FormData (includes boundary)
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(buildUrl(path, params), {
    ...rest,
    headers,
    body:
      body !== undefined
        ? isFormData
          ? (body as FormData)
          : JSON.stringify(body)
        : undefined,
  });

  // ── 401: try refresh (single-flight), then retry once ──────────────────────
  if (
    response.status === 401 &&
    !skipRefresh &&
    typeof window !== 'undefined'
  ) {
    invalidateTokenCache();
    const result = await refreshSession();

    if (result === 'invalid') {
      // The refresh token itself is dead — this is a genuine logout.
      window.location.href = '/login';
      throw new ApiError(401, 'Session expired. Please sign in again.');
    }

    if (result === 'error') {
      // Transient refresh failure (backend 5xx / network). Keep the session
      // and surface a retryable error instead of bouncing to /login.
      throw new ApiError(
        503,
        'Could not refresh your session. Please try again.',
      );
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
      meta: envelope.meta as Record<string, unknown> | undefined,
    };
  }

  return { data: data as T };
}

/* ─── Convenience methods ────────────────────────────────────── */

export const api = {
  get<T>(
    path: string,
    params?: ApiFetchOptions['params'],
    opts?: ApiFetchOptions,
  ) {
    if (
      opts?.cache === 'no-store' ||
      opts?.skipClientCache ||
      typeof window === 'undefined'
    ) {
      return apiFetch<T>(path, { method: 'GET', params, ...opts });
    }

    const key = getCacheKey(path, params);
    const cached = _getCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return Promise.resolve(cached.value as ApiResponse<T>);
    }
    if (cached) _getCache.delete(key);

    const pending = _getInFlight.get(key);
    if (pending) return pending as Promise<ApiResponse<T>>;

    const request = apiFetch<T>(path, { method: 'GET', params, ...opts })
      .then((response) => {
        _getCache.set(key, {
          expiresAt: Date.now() + GET_CACHE_MS,
          value: response as ApiResponse<unknown>,
        });
        return response;
      })
      .finally(() => _getInFlight.delete(key));

    _getInFlight.set(key, request as Promise<ApiResponse<unknown>>);
    return request;
  },

  async post<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    const response = await apiFetch<T>(path, { method: 'POST', body, ...opts });
    invalidateApiGetCache(resourceScope(path));
    return response;
  },

  async patch<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    const response = await apiFetch<T>(path, {
      method: 'PATCH',
      body,
      ...opts,
    });
    invalidateApiGetCache(resourceScope(path));
    return response;
  },

  async put<T>(path: string, body?: unknown, opts?: ApiFetchOptions) {
    const response = await apiFetch<T>(path, { method: 'PUT', body, ...opts });
    invalidateApiGetCache(resourceScope(path));
    return response;
  },

  async delete<T>(path: string, opts?: ApiFetchOptions) {
    const response = await apiFetch<T>(path, { method: 'DELETE', ...opts });
    invalidateApiGetCache(resourceScope(path));
    return response;
  },
};

/**
 * Rewrites a tenant-relative path (e.g. `/cards`) to its Studio-scoped
 * equivalent (`/studio/tenants/{id}/cards`) when a Studio super-admin is
 * operating on a specific tenant's data. Pass `undefined` to keep the path
 * as-is — used by every lib client that's shared between a tenant's own
 * read-only view and Studio's full-access view of the same resource.
 */
export function studioScopedPath(path: string, studioTenantId?: string): string {
  return studioTenantId ? `/studio/tenants/${studioTenantId}${path}` : path;
}
