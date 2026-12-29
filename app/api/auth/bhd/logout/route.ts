import { NextResponse } from 'next/server';
import { endSessionUrl, isSafeNextPath, isSsoConfigured } from '@/lib/bhd/identity';
import { destroySession, getSessionUser, SESSION_COOKIE } from '@/lib/auth';
import { writeAudit } from '@/lib/audit';

export const runtime = 'nodejs';

async function logout(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const cont = url.searchParams.get('continue') || '';
  const all = url.searchParams.get('all') === '1';

  const user = await getSessionUser();
  await destroySession();
  if (user) await writeAudit({ userId: user.id, action: 'LOGOUT', entityType: 'User', entityId: user.id });

  let target: string;
  if (cont.startsWith('http://') || cont.startsWith('https://')) {
    target = cont;
  } else if (isSafeNextPath(cont)) {
    target = new URL(cont, origin).toString();
  } else if (isSsoConfigured()) {
    target = endSessionUrl(origin, all);
  } else {
    target = new URL('/', origin).toString();
  }

  const response = NextResponse.redirect(target, 303);
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', expires: new Date(0) });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const GET = logout;
export const POST = logout;
