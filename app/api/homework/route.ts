import { requireUser } from '@/lib/auth';
import { assertParentOwnsStudent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { isStaff } from '@/lib/permissions';
import { notifyUser } from '@/lib/notifications';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const studentId = new URL(request.url).searchParams.get('studentId');
    if (studentId) await assertParentOwnsStudent(user, studentId);
    const where = studentId
      ? { studentId }
      : user.role === 'STUDENT'
        ? { student: { userId: user.id } }
        : user.role === 'PARENT'
          ? { student: { parentLinks: { some: { isVerified: true, parent: { userId: user.id } } } } }
          : user.role === 'TEACHER'
            ? { teacherId: user.id }
            : isStaff(user.role)
              ? {}
              : { id: '__none__' };
    const homework = await prisma.homework.findMany({
      where,
      include: {
        student: { include: { user: { select: publicUserSelect } } },
        teacher: { select: publicUserSelect },
      },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
    return jsonOk({ homework });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const body = await request.json();
    if (!body.studentId || !String(body.title || '').trim()) {
      throw new AppError(400, 'VALIDATION_ERROR', 'اختر الطالب واكتب عنوان الواجب.');
    }
    await assertParentOwnsStudent(user, body.studentId);
    const homework = await prisma.homework.create({
      data: {
        studentId: body.studentId,
        teacherId: user.id,
        sessionId: body.sessionId || undefined,
        title: String(body.title).trim(),
        details: body.details ? String(body.details).trim() : undefined,
        dueAt: body.dueAt ? new Date(body.dueAt) : undefined,
      },
    });
    const student = await prisma.studentProfile.findUnique({
      where: { id: body.studentId },
      include: { user: true, parentLinks: { include: { parent: true } } },
    });
    if (student) {
      await notifyUser({ userId: student.userId, title: 'واجب جديد', body: homework.title });
      for (const link of student.parentLinks) {
        await notifyUser({ userId: link.parent.userId, title: 'واجب جديد لابنك', body: `${student.user.fullName}: ${homework.title}` });
      }
    }
    return jsonOk({ homework }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const homework = await prisma.homework.findUnique({ where: { id: body.id }, include: { student: true } });
    if (!homework) throw new AppError(404, 'NOT_FOUND', 'الواجب غير موجود.');
    await assertParentOwnsStudent(user, homework.studentId);

    if (user.role === 'STUDENT' || user.role === 'PARENT') {
      const updated = await prisma.homework.update({
        where: { id: homework.id },
        data: { status: 'SUBMITTED', submittedAt: new Date() },
      });
      await notifyUser({ userId: homework.teacherId, title: 'تم تسليم واجب', body: homework.title });
      return jsonOk({ homework: updated });
    }

    if (user.role !== 'TEACHER' && !isStaff(user.role) && user.role !== 'ACADEMIC_SUPERVISOR') {
      throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية مراجعة الواجب.');
    }
    const updated = await prisma.homework.update({
      where: { id: homework.id },
      data: {
        status: 'REVIEWED',
        reviewNotes: body.reviewNotes ? String(body.reviewNotes).trim() : homework.reviewNotes,
      },
    });
    await notifyUser({ userId: homework.student.userId, title: 'مراجعة واجب', body: body.reviewNotes || homework.title });
    return jsonOk({ homework: updated });
  } catch (error) {
    return jsonError(error);
  }
}
