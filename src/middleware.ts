// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

interface JWTPayload {
  exp?: number;
  role?: string;
}

function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1]!;
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as JWTPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(decoded: { exp?: number } | null): boolean {
  if (!decoded?.exp) return true;
  return decoded.exp * 1000 < Date.now();
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  console.log('Middleware checking path:', pathname);

  const refreshToken = request.cookies.get('refreshToken')?.value;
  const accessToken = request.cookies.get('accessToken')?.value;

  // ── No refresh token = not logged in at all ──────────────────────────────
  if (!refreshToken) {
    if (pathname.startsWith('/dashboard') || pathname === '/MyProfile' || pathname === '/ticket' || pathname === '/' || pathname === '/newTicket') {
      console.log('No refresh token, routing to /signin');
      return NextResponse.redirect(new URL('/signin', request.url));
    }
    // '/' and '/signin' are fine to visit without a token
    return NextResponse.next();
  }

  // ── Refresh token present — check it isn't dead ───────────────────────────
  const decodedRefresh = decodeJWT(refreshToken);
  if (!decodedRefresh || isTokenExpired(decodedRefresh)) {
    console.log('before making a call to backend, Refresh token expired, routing to /signin');
    const response = NextResponse.redirect(new URL('/signin', request.url));
    // Clear the dead cookies so the browser doesn't keep sending them
    response.cookies.delete('refreshToken');
    response.cookies.delete('accessToken');
    return response;
  }

  // ── Access token missing or expired — refresh inline ─────────────────────
  const decodedAccess = accessToken ? decodeJWT(accessToken) : null;
  const accessExpired = !accessToken || isTokenExpired(decodedAccess);

  if (accessExpired) {
    console.log('Access token expired, calling Express to refresh...');

    try {
      const refreshed = await fetch(
        // Use private env var — no NEXT_PUBLIC_ prefix needed here
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/web/refresh`,
        {
          method: 'POST',
          headers: {
            Cookie: `refreshToken=${refreshToken}`,
          },
        }
      );

      if (!refreshed.ok) {
        console.warn('Express refresh failed, routing to /signin');
        const response = NextResponse.redirect(new URL('/signin', request.url));
        response.cookies.delete('refreshToken');
        response.cookies.delete('accessToken');
        return response;
      }

      console.log('Express refresh succeeded, forwarding new cookies');

      // Forward every Set-Cookie header Express sent back onto the response
      const response = NextResponse.redirect(request.url);
      const setCookies: string[] =
        typeof (refreshed.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie === 'function'
          ? (refreshed.headers as Headers & { getSetCookie: () => string[] }).getSetCookie()
          : [];

      for (const cookie of setCookies) {
        response.headers.append('set-cookie', cookie);
      }

      // We don't have the new decoded access token yet at this point,
      // so derive the role from the refresh token payload (it's still valid)
      const userRole = decodedRefresh.role;
      const targetDashboard = userRole
        ? `/dashboard/${userRole}`
        : '/dashboard';

      // Still enforce role guard even after a refresh
      if (
        pathname.startsWith('/dashboard') &&
        userRole &&
        !pathname.startsWith(targetDashboard)
      ) {
        console.log(`Role mismatch after refresh. Forcing to ${targetDashboard}`);
        return NextResponse.redirect(new URL(targetDashboard, request.url));
      }

      return response;
    } catch (err) {
      // Network error reaching Express — fail safe to signin
      console.error('Middleware refresh fetch threw:', err);
      return NextResponse.redirect(new URL('/signin', request.url));
    }
  }

  // ── Access token is valid — normal guard logic ────────────────────────────
  const userRole = decodedAccess?.role ?? decodedRefresh.role;
  const targetDashboard = userRole ? `/dashboard/${userRole}` : '/dashboard';

  // Root path: logged-in users go to their dashboard
  if (pathname === '/') {
    console.log('Root path, user logged in, routing to dashboard');
    return NextResponse.redirect(new URL(targetDashboard, request.url));
  }

  // Protect dashboard routes
  if (pathname.startsWith('/dashboard')) {
    // Role guard: stop users manually typing the wrong sub-dashboard in the URL bar
    if (userRole && !pathname.startsWith(targetDashboard)) {
      console.log(`Role mismatch. Forcing ${userRole} to ${targetDashboard}`);
      return NextResponse.redirect(new URL(targetDashboard, request.url));
    }
  }

  // Don't let logged-in users visit /signin
  if (pathname === '/signin') {
    console.log('User already logged in, bypassing to dashboard');
    return NextResponse.redirect(new URL(targetDashboard, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/', '/signin', '/MyProfile', '/ticket','/newTicket'],
};