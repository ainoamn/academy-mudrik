import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { canManageAcademics, isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';
import { notifyUser } from '@/lib/notifications';
import { evaluateWirdDiscipline } from '@/lib/discipline';

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'PARENT' || user.role === 'STUDENT') {
      const studentIds = user.role === 'STUDENT'
        ? [(await prisma.studentProfile.findUnique({ where: { userId: user.id } }))?.id].filter(Boolean) as string[]
        : (await prisma.parentStudent.findMany({ where: { isVerified: true, parent: { userId: user.id } } })).map((row) => row.studentId);
      for (const id of studentIds) await evaluateWirdDiscipline(id);
      const [warnings, reenrollments] = await Promise.all([
        prisma.behaviorEvent.findMany({
          where: { studentId: { in: studentIds } },
          include: { student: { include: { user: { select: publicUserSelect } } } },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        prisma.reenrollmentRequest.findMany({ where: { studentId: { in: studentIds } }, orderBy: { createdAt: 'desc' } }),
      ]);
      return jsonOk({ warnings, reenrollments });
    }
    const warnings = await prisma.behaviorEvent.findMany({
      where: user.role === 'TEACHER' ? { student: { enrollments: { some: { group: { teacherId: user.id } } } } } : {},
      include: { student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
    const reenrollments = await prisma.reenrollmentRequest.findMany({
      include: { student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    const recommended = await prisma.studentProfile.findMany({
      where: { academicStatus: { in: ['EXCLUSION_RECOMMENDED', 'EXCLUDED'] } },
      include: { user: { select: publicUserSelect } },
    });
    return jsonOk({ warnings, reenrollments, recommended });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    if (body.action === 'reenrol') {
      const student = user.role === 'STUDENT'
        ? await prisma.studentProfile.findUnique({ where: { userId: user.id } })
        : await prisma.studentProfile.findUnique({ where: { id: body.studentId } });
      if (!student) throw new AppError(404, 'NOT_FOUND', 'ملف الطالب غير موجود.');
      if (user.role === 'PARENT') {
        const link = await prisma.parentStudent.findFirst({ where: { studentId: student.id, parent: { userId: user.id }, isVerified: true } });
        if (!link) throw new AppError(403, 'FORBIDDEN', 'لا يمكنك طلب إعادة قيد لهذا الطالب.');
      }
      const created = await prisma.reenrollmentRequest.create({
        data: { studentId: student.id, reason: body.reason || 'طلب العودة إلى الحلقة بعد الاستبعاد.' },
      });
      return jsonOk({ request: created }, 201);
    }
    if (!canManageAcademics(user.role) && !isStaff(user.role) && user.role !== 'TEACHER') {
      throw new AppError(403, 'FORBIDDEN', 'اعتماد الاستبعاد متاح للمعلم أو المشرف.');
    }
    if (body.action === 'exclude') {
      if (!canManageAcademics(user.role) && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        throw new AppError(403, 'FORBIDDEN', 'الاستبعاد النهائي يحتاج اعتماد المشرف أو الإدارة.');
      }
      await prisma.studentProfile.update({ where: { id: body.studentId }, data: { academicStatus: 'EXCLUDED' } });
      await prisma.enrollment.updateMany({ where: { studentId: body.studentId, status: 'ACTIVE' }, data: { status: 'WITHDRAWN' } });
      const student = await prisma.studentProfile.findUnique({ where: { id: body.studentId }, include: { user: true, parentLinks: { include: { parent: true } } } });
      if (student) {
        await notifyUser({ userId: student.userId, title: 'تم الاستبعاد من الحلقة', body: 'يمكنك تقديم طلب إعادة قيد من بوابة الطالب أو ولي الأمر.' });
        for (const link of student.parentLinks) {
          await notifyUser({ userId: link.parent.userId, title: 'تم استبعاد الابن من الحلقة', body: `${student.user.fullName} أُخرج من الحلقة بعد مراجعة الإدارة.` });
        }
      }
      return jsonOk({ ok: true });
    }
    if (body.action === 'review-reenrol') {
      if (!canManageAcademics(user.role) && !isStaff(user.role)) throw new AppError(403, 'FORBIDDEN', 'مراجعة إعادة القيد للإدارة.');
      const updated = await prisma.reenrollmentRequest.update({
        where: { id: body.id },
        data: { status: body.status, reviewNotes: body.reviewNotes, reviewedById: user.id, reviewedAt: new Date() },
      });
      if (body.status === 'APPROVED') {
        await prisma.studentProfile.update({ where: { id: updated.studentId }, data: { academicStatus: 'ACTIVE' } });
        await prisma.enrollment.updateMany({ where: { studentId: updated.studentId, status: 'WITHDRAWN' }, data: { status: 'ACTIVE' } });
      }
      return jsonOk({ request: updated });
    }
    throw new AppError(400, 'UNKNOWN_ACTION', 'الإجراء غير معروف.');
  } catch (error) {
    return jsonError(error);
  }
}
