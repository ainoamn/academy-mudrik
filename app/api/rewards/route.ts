import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canManageEngagement } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { notifyUser } from '@/lib/notifications';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'PARENT') throw new AppError(403, 'FORBIDDEN', 'استخدم بوابة ولي الأمر للاطلاع على أبناءك.');
    const where = user.role === 'STUDENT' ? { student: { userId: user.id } } : user.role === 'TEACHER' ? { student: { enrollments: { some: { group: { teacherId: user.id } } } } } : {};
    const rewards = await prisma.rewardEvent.findMany({
      where,
      include: { student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { awardedAt: 'desc' },
      take: 100,
    });
    const behavior = await prisma.behaviorEvent.findMany({
      where,
      include: { student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return jsonOk({ rewards, behavior });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageEngagement(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تسجيل المكافآت أو التنبيهات.');
    const body = await request.json();
    if (body.kind === 'behavior') {
      const event = await prisma.behaviorEvent.create({
        data: {
          studentId: body.studentId,
          recordedById: user.id,
          type: body.type,
          severity: body.severity || 'INFO',
          title: body.title,
          details: body.details,
          actionRequired: Boolean(body.actionRequired),
        },
      });
      const parents = await prisma.parentStudent.findMany({ where: { studentId: body.studentId, isVerified: true }, include: { parent: true } });
      for (const link of parents) {
        await notifyUser({ userId: link.parent.userId, title: body.title, body: body.details || 'تم تسجيل ملاحظة تربوية.' });
        await prisma.behaviorEvent.update({ where: { id: event.id }, data: { guardianNotifiedAt: new Date() } });
      }
      return jsonOk({ event }, 201);
    }
    const reward = await prisma.rewardEvent.create({
      data: {
        studentId: body.studentId,
        issuedById: user.id,
        kind: body.rewardKind || 'POINTS',
        title: body.title,
        description: body.description,
        points: Number(body.points || 0),
        source: body.source || 'MANUAL',
      },
    });
    return jsonOk({ reward }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
