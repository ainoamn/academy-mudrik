import { destroySession, getSessionUser } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';
import { writeAudit } from '@/lib/audit';
import { endSessionUrl, isSsoConfigured } from '@/lib/bhd/identity';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    await destroySession();
    if (user) await writeAudit({ userId: user.id, action: 'LOGOUT', entityType: 'User', entityId: user.id });
    const origin = new URL(request.url).origin;
    return jsonOk({
      ok: true,
      redirectTo: isSsoConfigured() ? endSessionUrl(origin) : '/login',
    });
  } catch (error) {
    return jsonError(error);
  }
}
