import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  BHD_OAUTH_STATE_COOKIE,
  exchangeAuthorizationCode,
  isSafeNextPath,
  isSsoConfigured,
  oauthStateCookieOptions,
  readVerifiedIdentityProfile,
} from '@/lib/bhd/identity';
import { upsertUserFromIdentity } from '@/lib/bhd/upsert-user';
import { attachSessionCookie, createSessionRecord, destroySession } from '@/lib/auth';
import { dashboardPath, isStaff } from '@/lib/permissions';
import { writeAudit } from '@/lib/audit';

export const runtime = 'nodejs';

type StatePayload = {
  state: string;
  nonce: string;
  verifier: string;
  returnTo: string;
  redirectUri: string;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const fail = (code: string) => NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(code)}`, origin));

  if (!isSsoConfigured()) {
    return NextResponse.json({ message: 'BHD_OAUTH_CLIENT_ID missing' }, { status: 503 });
  }

  const jar = await cookies();
  let saved: StatePayload;
  try {
    saved = JSON.parse(jar.get(BHD_OAUTH_STATE_COOKIE)?.value || '') as StatePayload;
  } catch {
    return fail('state');
  }

  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  if (url.searchParams.get('error') || saved.state !== state || !code) return fail('state');

  let profile;
  try {
    const tokens = await exchangeAuthorizationCode({
      code,
      redirectUri: saved.redirectUri,
      codeVerifier: saved.verifier,
    });
    profile = await readVerifiedIdentityProfile(tokens.idToken, saved.nonce, tokens.accessToken);
  } catch {
    return fail('token');
  }

  await destroySession();
  const user = await upsertUserFromIdentity(profile);
  if (user.status !== 'ACTIVE') return fail('inactive');
  const token = await createSessionRecord(user.id, {
    ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
    userAgent: request.headers.get('user-agent') ?? undefined,
  });
  await writeAudit({ userId: user.id, action: 'LOGIN_SSO', entityType: 'User', entityId: user.id });

  const requested = isSafeNextPath(saved.returnTo) && saved.returnTo !== '/' ? saved.returnTo : dashboardPath(user.role);
  const dest = (requested === '/ADMIN' || requested.startsWith('/ADMIN/') || requested === '/admin' || requested.startsWith('/admin/')) && !isStaff(user.role)
    ? '/no-admin'
    : requested;
  const response = NextResponse.redirect(new URL(dest, origin));
  response.cookies.set(BHD_OAUTH_STATE_COOKIE, '', { ...oauthStateCookieOptions(), maxAge: 0 });
  attachSessionCookie(response, token);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
