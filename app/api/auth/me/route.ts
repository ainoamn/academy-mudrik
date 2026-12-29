import { getSessionUser } from '@/lib/auth';
import { jsonOk } from '@/lib/http';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonOk({ user: null });
  const unread = await prisma.notification.count({ where: { userId: user.id, readAt: null } });
  return jsonOk({
    user: {
      ...user,
      id: user.bhdSub || user.id,
      academyUserId: user.id,
    },
    unreadNotifications: unread,
  });
}
