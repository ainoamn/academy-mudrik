import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

function adminReturnTo(request: Request): string {
  const raw = new URL(request.url).searchParams.get('next')?.trim() || '/admin';
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('://') || raw.includes('\\')) {
    return '/admin';
  }
  return raw;
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const returnTo = adminReturnTo(request);
  return NextResponse.redirect(new URL(`/api/auth/bhd/start?returnTo=${encodeURIComponent(returnTo)}`, origin));
}
