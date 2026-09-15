import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/reset-password',
  '/privacy-policy',
  '/terms-of-service',
  '/get-started',
  '/admin-setup',
  '/onboarding',
]);

const PUBLIC_PREFIXES = ['/_next', '/api', '/favicon.ico'];

const COOKIE_ACCESS  = 'atlas_access';
const COOKIE_REFRESH = 'atlas_refresh';
const COOKIE_USER    = 'atlas_user';

// /dashboard is ADMIN-only. Staff are always sent to their module.
// NOTE: this file can't see per-tenant module entitlements, so
// academics-family roles list /attendance too — the sidebar + ModuleGate
// still hide/redirect it for tenants that don't have the Attendance module.
const STAFF_ROLE_HOME: Record<string, string> = {
  academic:        '/academics',
  discipline:      '/academics',
  'staff-academics': '/academics',
  medical:         '/academics',
  // Director of Studies — attendance-first (Class Attendance oversight lives
  // in the Attendance module); reachable even on attendance-only tenants.
  studies:         '/attendance',
  dos:             '/attendance',
  finance:         '/finance',
  library:         '/academics', // Library module disabled for MVP
  operations:      '/academics',
  admin:           '/academics',
};

// Prefixes each staff role may visit — /dashboard is never included
const STAFF_ROLE_PREFIX: Record<string, string[]> = {
  academic:        ['/academics', '/attendance'],
  discipline:      ['/academics', '/attendance'],
  'staff-academics': ['/academics', '/attendance'],
  medical:         ['/academics', '/attendance'],
  studies:         ['/attendance', '/academics'],
  dos:             ['/attendance', '/academics'],
  finance:         ['/finance'],
  library:         ['/library'],
  operations:      ['/academics', '/attendance'],
  admin:           ['/academics', '/attendance', '/finance', '/library', '/students', '/teachers', '/staff', '/messages', '/settings', '/logistics'],
};

// Safe fallback when staffRole is unknown/null
const STAFF_DEFAULT_HOME = '/academics';

// Teachers live entirely inside their own portal
const TEACHER_HOME = '/teacher';

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

interface CookieUser {
  role?: string;
  userType?: string;
  staffRole?: string;
  /** Per-tenant module entitlements. Empty / missing ⇒ fail-open (all on). */
  enabledModules?: string[];
}

/** Fail-open: no list ⇒ every module is available. */
function hasModule(u: CookieUser | null, key: string): boolean {
  const m = u?.enabledModules;
  if (!Array.isArray(m) || m.length === 0) return true;
  return m.includes(key);
}

/**
 * Where a staff member belongs when their role's default module is turned off
 * for the tenant — send them to a module they actually have (attendance, then
 * finance) rather than bouncing them onto a disabled /academics.
 */
function moduleHome(u: CookieUser | null): string | null {
  if (hasModule(u, 'academics')) return null;
  if (hasModule(u, 'attendance')) return '/attendance';
  if (hasModule(u, 'finance')) return '/finance';
  return null;
}

function staffHome(u: CookieUser | null): string {
  const sr = u?.staffRole?.toLowerCase();
  return (
    moduleHome(u) ?? (sr && STAFF_ROLE_HOME[sr]) ?? STAFF_DEFAULT_HOME
  );
}

function parseCookieUser(request: NextRequest): CookieUser | null {
  const raw = request.cookies.get(COOKIE_USER)?.value;
  if (!raw) return null;
  for (const attempt of [raw, decodeURIComponent(raw)]) {
    try { return JSON.parse(attempt) as CookieUser; } catch { /* try next */ }
  }
  return null;
}

function getUserIdentifier(request: NextRequest): string | null {
  const user = parseCookieUser(request);
  return (user?.role || user?.userType) ?? null;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = !!(
    request.cookies.get(COOKIE_ACCESS)?.value ||
    request.cookies.get(COOKIE_REFRESH)?.value
  );

  // ── Public routes ─────────────────────────────────────────────
  if (isPublic(pathname)) {
    if (pathname === '/login' && hasSession) {
      const cookieUser = parseCookieUser(request);
      const role = cookieUser?.role;
      if (role === 'SUPER_ADMIN') return NextResponse.redirect(new URL('/studio', request.url));
      if (role === 'STAFF') {
        return NextResponse.redirect(
          new URL(staffHome(cookieUser), request.url),
        );
      }
      if (role === 'TEACHER') return NextResponse.redirect(new URL(TEACHER_HOME, request.url));
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // ── No session → login ────────────────────────────────────────
  if (!hasSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ── MVP: Library & Logistics modules are disabled — the pages are
  //    mockups, so keep them unreachable even by direct URL. ──────
  if (['/library', '/logistics'].some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    const u = parseCookieUser(request);
    let home = STAFF_DEFAULT_HOME;
    if (u?.role === 'SUPER_ADMIN') home = '/studio';
    else if (u?.role === 'ADMIN') home = '/dashboard';
    else if (u?.role === 'TEACHER') home = TEACHER_HOME;
    else if (u?.role === 'STAFF') home = staffHome(u);
    return NextResponse.redirect(new URL(home, request.url));
  }

  // ── Role-based route enforcement ──────────────────────────────
  const cookieUser = parseCookieUser(request);
  const role = cookieUser?.role;

  // SUPER_ADMIN → /studio only
  if (role === 'SUPER_ADMIN' && !pathname.startsWith('/studio')) {
    return NextResponse.redirect(new URL('/studio', request.url));
  }

  // /studio → SUPER_ADMIN only
  if (pathname.startsWith('/studio') && role !== 'SUPER_ADMIN') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Atlas Connect is reachable by every staff-side role (teacher, every
  // STAFF sub-role, admin) — bypass the portal-confinement checks below.
  // Only SUPER_ADMIN (studio-only) is excluded.
  if (pathname.startsWith('/messages') && role && role !== 'SUPER_ADMIN') {
    return NextResponse.next();
  }

  // TEACHER → confined to their portal (settings page is shared)
  if (role === 'TEACHER' && !pathname.startsWith(TEACHER_HOME) && pathname !== '/settings') {
    return NextResponse.redirect(new URL(TEACHER_HOME, request.url));
  }
  // /teacher → TEACHER (and ADMIN for preview) only
  if (pathname.startsWith(TEACHER_HOME) && role !== 'TEACHER' && role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // /dashboard → ADMIN only (never STAFF)
  if (pathname.startsWith('/dashboard') && role === 'STAFF') {
    return NextResponse.redirect(new URL(staffHome(cookieUser), request.url));
  }

  // STAFF → enforce their allowed module prefixes, and never let them land on
  // a module page whose module is turned off for the tenant.
  if (role === 'STAFF') {
    const staffRole = cookieUser?.staffRole?.toLowerCase();
    // When staffRole is unknown, fall back to default home so it's always reachable
    const allowed: string[] = (staffRole ? STAFF_ROLE_PREFIX[staffRole] : undefined) ?? [STAFF_DEFAULT_HOME];
    const inAllowed = allowed.some((prefix) => pathname.startsWith(prefix));
    const moduleOff =
      (pathname.startsWith('/academics') && !hasModule(cookieUser, 'academics')) ||
      (pathname.startsWith('/attendance') && !hasModule(cookieUser, 'attendance')) ||
      (pathname.startsWith('/finance') && !hasModule(cookieUser, 'finance'));
    // Device management is admin-only.
    const adminOnly = pathname.startsWith('/attendance/devices');
    if (!inAllowed || moduleOff || adminOnly) {
      return NextResponse.redirect(
        new URL(staffHome(cookieUser), request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff2?|ttf|otf)).*)',],
};
