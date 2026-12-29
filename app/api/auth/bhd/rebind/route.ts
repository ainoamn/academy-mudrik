import { NextResponse } from 'next/server';
import { identityIssuer, isSsoConfigured, safeReturnPath } from '@/lib/bhd/identity';
import { upsertUserFromIdentity } from '@/lib/bhd/upsert-user';
import { attachSessionCookie, createSessionRecord, destroySession, getSessionUser } from '@/lib/auth';

export const runtime = 'nodejs';

async function profileFromWindowToken(token: string) {
  const response = await fetch(`${identityIssuer()}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`me_${response.status}`);
  const body = (await response.json()) as {
    user?: { id?: string; email?: string; name?: string; phone?: string } | null;
  };
  const user = body.user;
  const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : '';
  if (!user?.id || !email) throw new Error('claims');
  return {
    sub: user.id,
    email,
    name: typeof user.name === 'string' && user.name.trim() ? user.name.trim() : email,
    phone: typeof user.phone === 'string' ? user.phone : null,
  };
}

function bindReturnPath(returnTo: string, sub: string) {
  const safe = safeReturnPath(returnTo);
  try {
    const url = new URL(safe, 'https://bhd.local');
    url.searchParams.set('au', sub);
    url.searchParams.set('_bhd', String(Date.now()));
    return `${url.pathname}${url.search}`;
  } catch {
    return safe;
  }
}

function wantsJson(request: Request) {
  return (request.headers.get('accept') || '').includes('application/json');
}

async function rebind(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const json = wantsJson(request);

  if (!isSsoConfigured()) {
    return NextResponse.json({ ok: false, error: 'sso' }, { status: 503 });
  }

  let token = '';
  let returnTo = '/';
  const contentType = request.headers.get('content-type') || '';
  if (request.method === 'POST' && contentType.includes('application/json')) {
    const body = (await request.json().catch(() => ({}))) as { token?: string; returnTo?: string };
    token = typeof body.token === 'string' ? body.token.trim() : '';
    returnTo = safeReturnPath(body.returnTo);
  } else if (request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    token = String(form?.get('token') || '').trim();
    returnTo = safeReturnPath(String(form?.get('returnTo') || ''));
  } else {
    returnTo = safeReturnPath(url.searchParams.get('returnTo'));
  }

  const header = request.headers.get('authorization');
  if (!token && header?.toLowerCase().startsWith('bearer ')) token = header.slice(7).trim();

  if (!token || token.length < 20) {
    if (json) return NextResponse.json({ ok: false, error: 'token' }, { status: 401 });
    return NextResponse.redirect(new URL(`/api/auth/bhd/start?returnTo=${encodeURIComponent(returnTo)}`, origin), 303);
  }

  try {
    const profile = await profileFromWindowToken(token);
    const current = await getSessionUser();
    if (current?.bhdSub === profile.sub) {
      if (json) {
        return NextResponse.json(
          { ok: true, unchanged: true, user: { id: profile.sub, email: current.email, name: current.fullName } },
          { headers: { 'Cache-Control': 'no-store' } },
        );
      }
      return NextResponse.redirect(new URL(bindReturnPath(returnTo, profile.sub), origin), 303);
    }

    await destroySession();
    const user = await upsertUserFromIdentity(profile);
    const session = await createSessionRecord(user.id);
    if (json) {
      const response = NextResponse.json(
        { ok: true, user: { id: profile.sub, email: user.email, name: user.fullName } },
        { headers: { 'Cache-Control': 'no-store' } },
      );
      attachSessionCookie(response, session);
      return response;
    }
    const response = NextResponse.redirect(new URL(bindReturnPath(returnTo, profile.sub), origin), 303);
    attachSessionCookie(response, session);
    return response;
  } catch {
    if (json) return NextResponse.json({ ok: false, error: 'rebind' }, { status: 401 });
    return NextResponse.redirect(
      new URL(
        `/api/auth/bhd/logout?continue=${encodeURIComponent(`/api/auth/bhd/start?returnTo=${encodeURIComponent(returnTo)}`)}`,
        origin,
      ),
      303,
    );
  }
}

export const GET = rebind;
export const POST = rebind;
