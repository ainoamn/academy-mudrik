import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { assertTeacherOwnsGroup } from '@/lib/access';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { parseBody, attendanceSchema } from '@/lib/validation';
import { notifyUser } from '@/lib/notifications';
import { publicUserSelect } from '@/lib/safe-user';
import { evaluateAbsenceDiscipline, resolveAttendanceWarnings } from '@/lib/discipline';

export async function GET(request: Request) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const sessionId = new URL(request.url).searchParams.get('sessionId');
    if (!sessionId) {
      const sessions = await prisma.learningSession.findMany({
        where: user.role === 'TEACHER' ? { teacherId: user.id } : {},
        include: { group: { include: { enrollments: { include: { student: { include: { user: { select: publicUserSelect } } } } } } }, attendance: true },
        orderBy: { scheduledAt: 'desc' },
        take: 20,
      });
      return jsonOk({ sessions });
    }
    const session = await prisma.learningSession.findUnique({
      where: { id: sessionId },
      include: { group: { include: { enrollments: { include: { student: { include: { user: { select: publicUserSelect } } } } } } }, attendance: true },
    });
    if (!session) throw new AppError(404, 'NOT_FOUND', 'الحصة غير موجودة.');
    await assertTeacherOwnsGroup(user, session.groupId);
    return jsonOk({ session });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const body = parseBody(attendanceSchema, await request.json());
    const session = await prisma.learningSession.findUnique({ where: { id: body.sessionId } });
    if (!session) throw new AppError(404, 'NOT_FOUND', 'الحصة غير موجودة.');
    await assertTeacherOwnsGroup(user, session.groupId);
    const enrolled = await prisma.enrollment.findFirst({ where: { groupId: session.groupId, studentId: body.studentId, status: 'ACTIVE' } });
    if (!enrolled) throw new AppError(403, 'NOT_IN_GROUP', 'الطالب غير مسجل في هذه الحلقة.');
    const record = await prisma.attendance.upsert({
      where: { sessionId_studentId: { sessionId: body.sessionId, studentId: body.studentId } },
      update: { status: body.status, note: body.note, markedById: user.id, markedAt: new Date() },
      create: { sessionId: body.sessionId, studentId: body.studentId, status: body.status, note: body.note, markedById: user.id },
    });
    if (body.status === 'ABSENT') {
      const parents = await prisma.parentStudent.findMany({ where: { studentId: body.studentId, isVerified: true }, include: { parent: true } });
      for (const link of parents) {
        await notifyUser({ userId: link.parent.userId, title: 'تسجيل غياب', body: 'تم تسجيل غياب لابنك عن إحدى الحصص.' });
      }
      await evaluateAbsenceDiscipline(body.studentId);
    }
    if (body.status === 'PRESENT' || body.status === 'LATE' || body.status === 'EXCUSED') {
      await resolveAttendanceWarnings(body.studentId);
    }
    return jsonOk({ attendance: record });
  } catch (error) {
    return jsonError(error);
  }
}
