import { randomBytes } from 'crypto';
import { requireUser } from '@/lib/auth';
import { assertParentOwnsStudent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics, isStaff } from '@/lib/permissions';
import { sequentialCode } from '@/lib/ids';
import { notifyUser } from '@/lib/notifications';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const studentId = new URL(request.url).searchParams.get('studentId');
    if (studentId) await assertParentOwnsStudent(user, studentId);
    const where = studentId
      ? { studentId, status: 'ISSUED' as const }
      : user.role === 'STUDENT'
        ? { student: { userId: user.id }, status: 'ISSUED' as const }
        : user.role === 'PARENT'
          ? { student: { parentLinks: { some: { isVerified: true, parent: { userId: user.id } } } }, status: 'ISSUED' as const }
          : isStaff(user.role) || user.role === 'TEACHER' || user.role === 'ACADEMIC_SUPERVISOR'
            ? {}
            : { id: '__none__' };
    const certificates = await prisma.certificate.findMany({
      where,
      include: { student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { issuedAt: 'desc' },
      take: 100,
    });
    return jsonOk({ certificates });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role) && user.role !== 'TEACHER') {
      throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إصدار الشهادات.');
    }
    const body = await request.json();
    if (!body.studentId || !String(body.title || '').trim()) {
      throw new AppError(400, 'VALIDATION_ERROR', 'اختر الطالب واكتب عنوان الشهادة.');
    }
    await assertParentOwnsStudent(user, body.studentId);
    const certificate = await prisma.certificate.create({
      data: {
        studentId: body.studentId,
        title: String(body.title).trim(),
        description: body.description ? String(body.description).trim() : undefined,
        certificateNo: sequentialCode('AZC'),
        verificationCode: randomBytes(6).toString('hex').toUpperCase(),
        status: 'ISSUED',
        issuedAt: new Date(),
      },
    });
    const student = await prisma.studentProfile.findUnique({
      where: { id: body.studentId },
      include: { parentLinks: { include: { parent: true } } },
    });
    if (student) {
      await notifyUser({ userId: student.userId, title: 'صدرت شهادة جديدة', body: certificate.title });
      for (const link of student.parentLinks) {
        await notifyUser({ userId: link.parent.userId, title: 'شهادة جديدة لابنك', body: certificate.title });
      }
    }
    return jsonOk({ certificate }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
