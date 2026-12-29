import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { parseBody, excuseSchema } from '@/lib/validation';
import { resolveAccessibleStudent } from '@/lib/family';
import { notifyUser } from '@/lib/notifications';
import { isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser();
    const where =
      user.role === 'STUDENT' ? { student: { userId: user.id } }
        : user.role === 'PARENT' ? { student: { parentLinks: { some: { isVerified: true, parent: { userId: user.id } } } } }
          : user.role === 'TEACHER' ? { OR: [{ group: { teacherId: user.id } }, { student: { enrollments: { some: { group: { teacherId: user.id } } } } }] }
            : isStaff(user.role) ? {}
              : { id: '__none__' };
    const excuses = await prisma.excuseRequest.findMany({
      where,
      include: { student: { include: { user: { select: publicUserSelect } } }, group: true },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
    return jsonOk({ excuses });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['STUDENT', 'PARENT']);
    const body = parseBody(excuseSchema, await request.json());
    const student = await resolveAccessibleStudent(user, body.studentId);
    const excuseDate = new Date(body.excuseDate);
    if (Number.isNaN(excuseDate.getTime())) throw new AppError(400, 'INVALID_DATE', 'تاريخ العذر غير صحيح.');
    const excuse = await prisma.excuseRequest.create({
      data: {
        studentId: student.id,
        groupId: body.groupId,
        sessionId: body.sessionId,
        submittedById: user.id,
        excuseDate,
        reason: body.reason,
      },
    });
    const enrollment = await prisma.enrollment.findFirst({
      where: { studentId: student.id, status: 'ACTIVE' },
      include: { group: true },
    });
    if (enrollment) {
      await notifyUser({ userId: enrollment.group.teacherId, title: 'طلب عذر جديد', body: `قدّم ${student.user.fullName} عذراً عن حلقة قادمة.` });
    }
    return jsonOk({ excuse }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
