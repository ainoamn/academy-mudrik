import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PROTECTED = ['/student', '/parent', '/teacher', '/admin', '/ADMIN', '/classroom'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!needsAuth) return NextResponse.next();
  const session = request.cookies.get('az_session')?.value;
  if (!session) {
    const start = new URL('/api/auth/bhd/start', request.url);
    start.searchParams.set('returnTo', pathname);
    return NextResponse.redirect(start);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/student/:path*', '/parent/:path*', '/teacher/:path*', '/admin/:path*', '/ADMIN', '/ADMIN/:path*', '/classroom/:path*'],
};
