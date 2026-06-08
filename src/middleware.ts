import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/privacy-policy',
  '/terms-of-service',
  '/get-started',
]);

const PUBLIC_PREFIXES = ['/_next', '/api', '/favicon.ico'];

const COOKIE_ACCESS  = 'atlas_access';
const COOKIE_REFRESH = 'atlas_refresh';
const COOKIE_USER    = 'atlas_user';

// Routes that each role is allowed to access.
// Everyone not listed here (ADMIN, SUPER_ADMIN, STAFF, TEACHER) gets the full shell.
const MODULE_HOME: Record<string, string> = {
  DOS: '/academics',  // Director of Studies
  DM:  '/academics',  // Discipline Master
};

const MODULE_PREFIX: Record<string, string> = {
  DOS: '/academics',
  DM:  '/academics',
};

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

function getUserIdentifier(request: NextRequest): string | null {
  const raw = request.cookies.get(COOKIE_USER)?.value;
  if (!raw) return null;
  for (const attempt of [raw, decodeURIComponent(raw)]) {
    try {
      const user = JSON.parse(attempt);
      // Check role first (DOS, DM are role-based routes), then fall back to userType
      return (user?.role || user?.userType) ?? null;
    } catch { /* try next */ }
  }
  return null;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = !!(
    request.cookies.get(COOKIE_ACCESS)?.value ||
    request.cookies.get(COOKIE_REFRESH)?.value
  );

  // ── Public routes ─────────────────────────────────────────────
  if (isPublic(pathname)) {
    if (pathname === '/login' && hasSession) {
      const identifier = getUserIdentifier(request);
      const home = (identifier && MODULE_HOME[identifier]) ?? '/dashboard';
      return NextResponse.redirect(new URL(home, request.url));
    }
    return NextResponse.next();
  }

  // ── No session → login ────────────────────────────────────────
  if (!hasSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ── Role-based route enforcement ──────────────────────────────
  const identifier = getUserIdentifier(request);

  if (identifier && MODULE_PREFIX[identifier]) {
    const allowedPrefix = MODULE_PREFIX[identifier];
    if (!pathname.startsWith(allowedPrefix)) {
      return NextResponse.redirect(new URL(allowedPrefix, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff2?|ttf|otf)).*)',],
};
