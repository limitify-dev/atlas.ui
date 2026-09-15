'use client';

/**
 * AuthContext
 *
 * Single source of truth for the authenticated user on the client side.
 *
 * Initialization strategy (no flash of wrong state):
 *  1. Synchronously read the `atlas_user` cookie — which is readable by JS
 *     (not httpOnly) — and pre-populate the user immediately.
 *  2. On mount, call GET /api/auth/me to verify the session and get fresh data.
 *     If the server returns 401, clear local state and redirect to /login.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { invalidateTokenCache, refreshSession } from '@/lib/api';
import type { AuthUser } from '@/types/auth';


/* ─── Context shape ──────────────────────────────────────────── */

interface AuthContextValue {
  /** Currently authenticated user, or null if unauthenticated. */
  user: AuthUser | null;
  /** True while the initial session verification is in flight. */
  isLoading: boolean;
  /** True once the session has been verified at least once. */
  isAuthenticated: boolean;
  /**
   * Sign in with email and password.
   * Throws on invalid credentials — catch in the login form to show errors.
   */
  login: (identifier: string, password: string) => Promise<void>;
  /** Sign out and redirect to /login. */
  logout: () => Promise<void>;
  /** Replace the local user object (e.g. after a profile update). */
  setUser: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/* ─── Provider ───────────────────────────────────────────────── */

export function AuthProvider({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: AuthUser | null;
}) {
  const router = useRouter();

  // initialUser comes from the server (root layout reads the cookie).
  // Both server and client start with the same value — no hydration mismatch.
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(!initialUser);
  const verifiedRef = useRef(false);

  /* ── Background session verification ── */
  useEffect(() => {
    if (verifiedRef.current) return;
    verifiedRef.current = true;

    // If cookie is present, verify silently in the background without
    // blocking the UI — middleware already guards the routes.
    async function verify() {
      try {
        let res = await fetch('/api/auth/me', { credentials: 'include' });

        // The access token cookie is short-lived (14 min) and expires on a
        // fixed schedule regardless of user activity. Before treating a 401
        // here as "logged out", try a silent refresh — the refresh token is
        // valid for 7 days. Crucially we go through the SHARED single-flight
        // refresh in api.ts, so this bootstrap and the first data fetch can't
        // both consume the same (single-use, rotated) refresh token and race
        // each other into a spurious logout.
        if (res.status === 401 || res.status === 403) {
          const result = await refreshSession();
          if (result === 'refreshed') {
            invalidateTokenCache();
            res = await fetch('/api/auth/me', { credentials: 'include' });
          } else if (result === 'error') {
            // Transient refresh failure — keep the current session and don't
            // bounce to /login over a momentary blip.
            return;
          }
          // 'invalid' falls through to the check below → genuine logout.
        }

        if (res.status === 401 || res.status === 403) {
          setUser(null);
          const pub = ['/', '/login', '/privacy-policy', '/terms-of-service', '/get-started'];
          if (!pub.includes(window.location.pathname)) {
            router.replace('/login');
          }
          return;
        }

        if (res.ok) {
          const { user: freshUser } = await res.json();
          setUser(freshUser);
        }
      } catch {
        // Network error — cookie state stands; middleware guards routes
      } finally {
        setIsLoading(false);
      }
    }

    verify();
  }, [router]);

  /* ── Login ── */
  const login = useCallback(async (identifier: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
      credentials: 'include',
    });

    const body = await res.json();

    if (!res.ok) {
      throw new Error(body.message ?? 'Login failed. Please try again.');
    }

    const loggedInUser: AuthUser = body.user;
    setUser(loggedInUser);

    // Hard redirect avoids RSC fetch failures on cross-module navigation
    window.location.replace(resolveHomePath(loggedInUser));
  }, []);

  /* ── Logout ── */
  const logout = useCallback(async () => {
    invalidateTokenCache();
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Best effort
    }
    setUser(null);
    router.replace('/login');
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      setUser,
    }),
    [user, isLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ─── Hook ───────────────────────────────────────────────────── */

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}

/* ─── Role-based redirect helper ────────────────────────────── */

const STAFF_ROLE_HOME: Record<string, string> = {
  academic:        '/academics',
  discipline:      '/academics',
  'staff-academics': '/academics',
  medical:         '/academics',
  finance:    '/finance',
  library:    '/library',
  operations: '/dashboard',
  admin:      '/dashboard',
};

export function resolveHomePath(user: AuthUser): string {
  if (user.role === 'SUPER_ADMIN') return '/studio';
  if (user.role === 'TEACHER') return '/teacher';

  // Module-scoped landing: a tenant that isn't on Academics shouldn't be
  // dropped onto the (academics-centric) dashboard or /academics — send them
  // straight to the module they do have. Fail-open: no list ⇒ full access.
  const mods: string[] = user.enabledModules ?? [];
  const scoped = mods.length > 0;
  const has = (key: string) => !scoped || mods.includes(key);
  const moduleHome = (): string | null => {
    if (has('academics')) return null;
    if (has('attendance')) return '/attendance';
    if (has('finance')) return '/finance';
    return null;
  };

  if (user.role === 'STAFF') {
    const staffRole = user.staffRole?.toLowerCase();
    if (staffRole === 'studies' || staffRole === 'dos') {
      return moduleHome() ?? '/academics';
    }
    return moduleHome() ?? (staffRole && STAFF_ROLE_HOME[staffRole]) ?? '/academics';
  }

  // ADMIN owns the whole tenant — the admin dashboard/shell is not
  // module-scoped, so land there regardless of which modules are enabled.
  // (moduleHome() is only meant to keep module-confined STAFF off /academics.)
  if (user.role === 'ADMIN') return '/dashboard';

  return moduleHome() ?? '/dashboard';
}
