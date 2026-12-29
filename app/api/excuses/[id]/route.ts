import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { notifyUser } from '@/lib/notifications';
import { isStaff } from '@/lib/permissions';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const { id } = await params;
    const { status, reviewNotes } = await request.json();
    if (!['APPROVED', 'REJECTED'].includes(status)) throw new AppError(400, 'INVALID_STATUS', 'حالة المراجعة غير صحيحة.');
    const excuse = await prisma.excuseRequest.findUnique({
      where: { id },
      include: { student: { include: { user: true, parentLinks: { include: { parent: true } } } }, group: true },
    });
    if (!excuse) throw new AppError(404, 'NOT_FOUND', 'طلب العذر غير موجود.');
    if (user.role === 'TEACHER' && excuse.group && excuse.group.teacherId !== user.id && !isStaff(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'لا يمكنك مراجعة عذر خارج حلقاتك.');
    }
    const updated = await prisma.excuseRequest.update({
      where: { id },
      data: { status, reviewNotes, reviewedById: user.id, reviewedAt: new Date() },
    });
    if (status === 'APPROVED' && excuse.sessionId) {
      await prisma.attendance.upsert({
        where: { sessionId_studentId: { sessionId: excuse.sessionId, studentId: excuse.studentId } },
        update: { status: 'EXCUSED', note: excuse.reason, markedById: user.id },
        create: { sessionId: excuse.sessionId, studentId: excuse.studentId, status: 'EXCUSED', note: excuse.reason, markedById: user.id },
      });
    }
    for (const link of excuse.student.parentLinks) {
      await notifyUser({
        userId: link.parent.userId,
        title: status === 'APPROVED' ? 'تم قبول العذر' : 'تم رفض العذر',
        body: `${excuse.student.user.fullName}: ${reviewNotes || excuse.reason}`,
      });
    }
    return jsonOk({ excuse: updated });
  } catch (error) {
    return jsonError(error);
  }
}
