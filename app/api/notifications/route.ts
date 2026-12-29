import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';

export async function GET() {
  try {
    const user = await requireUser();
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return jsonOk({ notifications });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const { id } = await request.json();
    await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { readAt: new Date() } });
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
