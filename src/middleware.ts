// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function decodeJWT(token: string) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1]!;
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isTokenExpired(decoded: { exp?: number } | null): boolean {
  if (!decoded?.exp) return true;
  return decoded.exp * 1000 < Date.now();
}



export function middleware(request: NextRequest) {
  const refreshToken = request.cookies.get('refreshToken')?.value;
  const accessToken = request.cookies.get('accessToken')?.value;  
  let decoded = null;
  if (refreshToken) {
    decoded = decodeJWT(refreshToken);
    if (!decoded || isTokenExpired(decoded)) {
      return NextResponse.redirect(new URL('/signin', request.url));
    }
  }
  const userRole = decoded?.role; // stored in the jwt payload as 'role'
  const { pathname } = request.nextUrl;

  console.log("Middleware checking path:", pathname);

  // Determine the correct dashboard path based on their role
  const targetDashboard = userRole ? `/dashboard/${userRole}` : '/dashboard';

  if (pathname === '/') {
    // redirect to signin for now if not logged in 
    if (!refreshToken) {
      console.log("No token found for root, routing to /signin");
      return NextResponse.redirect(new URL('/signin', request.url));
    }
  }

  // 1. RULE: Protect Dashboard routes
  if (pathname.startsWith('/dashboard')) {
    // If not logged in, boot to signin
    if (!refreshToken) {
      console.log("No token found for dashboard, routing to /signin");
      return NextResponse.redirect(new URL('/signin', request.url));
    }

    // Role Guard Enforcement: Stop a user from manually accessing the wrong sub-dashboard URL bar
    if (userRole && !pathname.startsWith(targetDashboard)) {
      console.log(`Role mismatch. Forcing ${userRole} to ${targetDashboard}`);
      return NextResponse.redirect(new URL(targetDashboard, request.url));
    }
  }

  // 2. RULE: If they are logged in, don't let them visit public login/landing pages
  if ((accessToken || refreshToken ) && (pathname === '/' || pathname === '/signin')) {
    console.log("User already logged in, bypassing to dashboard");
    return NextResponse.redirect(new URL(targetDashboard, request.url));
  }



  return NextResponse.next();
}

export const config = {
  // Apply only to dashboard pages, the landing page, and the signin page
  matcher: ['/dashboard/:path*', '/', '/signin', '/MyProfile'],
};
