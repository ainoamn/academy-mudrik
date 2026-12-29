import { destroySession, getSessionUser } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';
import { writeAudit } from '@/lib/audit';

export async function POST() {
  try {
    const user = await getSessionUser();
    await destroySession();
    if (user) await writeAudit({ userId: user.id, action: 'LOGOUT', entityType: 'User', entityId: user.id });
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
