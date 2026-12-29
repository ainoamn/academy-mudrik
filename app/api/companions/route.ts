import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { getStudentForUser } from '@/lib/access';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser(['STUDENT', 'PARENT', 'TEACHER']);
    if (user.role === 'TEACHER') {
      const pairs = await prisma.companionPair.findMany({
        where: { status: 'ACTIVE', group: { teacherId: user.id } },
        include: { student: { include: { user: { select: publicUserSelect } } }, companion: { include: { user: { select: publicUserSelect } } }, group: true },
      });
      return jsonOk({ pairs });
    }
    const student = user.role === 'STUDENT'
      ? await getStudentForUser(user)
      : null;
    const studentId = student?.id || new URL('/api/companions', 'http://local').searchParams.get('studentId');
    if (!studentId && user.role === 'PARENT') {
      return jsonOk({ pairs: [], classmates: [] });
    }
    const current = student || await prisma.studentProfile.findUnique({ where: { id: String(studentId) }, include: { user: true, currentLevel: true, requestedLevel: true } });
    if (!current) throw new AppError(404, 'NOT_FOUND', 'ملف الطالب غير موجود.');
    const enrollment = await prisma.enrollment.findFirst({
      where: { studentId: current.id, status: 'ACTIVE' },
      include: { group: { include: { enrollments: { where: { status: 'ACTIVE' }, include: { student: { include: { user: { select: publicUserSelect } } } } } } } },
    });
    const pair = await prisma.companionPair.findFirst({
      where: { studentId: current.id, status: 'ACTIVE' },
      include: { companion: { include: { user: { select: publicUserSelect } } } },
    });
    const classmates = (enrollment?.group.enrollments || [])
      .filter((row) => row.studentId !== current.id)
      .map((row) => ({ id: row.student.id, name: row.student.user.fullName }));
    return jsonOk({ pair, classmates, groupName: enrollment?.group.name });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['STUDENT', 'TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const { companionId, studentId, groupId } = await request.json();
    const student = user.role === 'STUDENT' ? await getStudentForUser(user) : await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) throw new AppError(404, 'NOT_FOUND', 'ملف الطالب غير موجود.');
    if (companionId === student.id) throw new AppError(400, 'INVALID_COMPANION', 'لا يمكن اختيار النفس رفيقاً.');
    const enrollment = await prisma.enrollment.findFirst({
      where: { studentId: student.id, status: 'ACTIVE', ...(groupId ? { groupId } : {}) },
    });
    if (!enrollment) throw new AppError(400, 'NO_GROUP', 'الطالب غير مسكن في حلقة.');
    const companionEnrollment = await prisma.enrollment.findFirst({
      where: { studentId: companionId, groupId: enrollment.groupId, status: 'ACTIVE' },
    });
    if (!companionEnrollment) throw new AppError(400, 'COMPANION_NOT_IN_GROUP', 'الرفيق يجب أن يكون من الحلقة نفسها.');
    await prisma.companionPair.updateMany({ where: { studentId: student.id, status: 'ACTIVE' }, data: { status: 'ENDED', endedAt: new Date() } });
    const pair = await prisma.companionPair.create({
      data: { groupId: enrollment.groupId, studentId: student.id, companionId, status: 'ACTIVE' },
    });
    return jsonOk({ pair }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
