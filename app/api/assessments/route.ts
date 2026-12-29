import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { assertParentOwnsStudent } from '@/lib/access';
import { jsonError, jsonOk } from '@/lib/http';
import { parseBody, memorizationSchema } from '@/lib/validation';
import { notifyUser } from '@/lib/notifications';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const studentId = new URL(request.url).searchParams.get('studentId');
    if (studentId) await assertParentOwnsStudent(user, studentId);
    const where = studentId
      ? { studentId }
      : user.role === 'TEACHER'
        ? { teacherId: user.id }
        : user.role === 'STUDENT'
          ? { student: { userId: user.id } }
          : {};
    const [records, assessments] = await Promise.all([
      prisma.memorizationRecord.findMany({ where, orderBy: { recordedAt: 'desc' }, take: 50, include: { student: { include: { user: { select: publicUserSelect } } } } }),
      prisma.assessment.findMany({
        where: studentId ? { studentId } : user.role === 'TEACHER' ? { teacherId: user.id } : user.role === 'STUDENT' ? { student: { userId: user.id }, isPublished: true } : {},
        orderBy: { assessedAt: 'desc' },
        take: 50,
      }),
    ]);
    return jsonOk({ records, assessments });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const body = await request.json();
    if (body.kind === 'assessment') {
      await assertParentOwnsStudent(user, body.studentId);
      const assessment = await prisma.assessment.create({
        data: {
          studentId: body.studentId,
          teacherId: user.id,
          sessionId: body.sessionId,
          assessmentType: body.assessmentType || 'RECITATION',
          score: body.score,
          gradeLabel: body.gradeLabel,
          strengths: body.strengths,
          improvement: body.improvement,
          isPublished: true,
        },
      });
      return jsonOk({ assessment }, 201);
    }
    const data = parseBody(memorizationSchema, body);
    await assertParentOwnsStudent(user, data.studentId);
    const record = await prisma.memorizationRecord.create({
      data: { ...data, teacherId: user.id },
    });
    const parents = await prisma.parentStudent.findMany({ where: { studentId: data.studentId, isVerified: true }, include: { parent: true } });
    for (const link of parents) {
      await notifyUser({ userId: link.parent.userId, title: 'نتيجة تسميع جديدة', body: data.teacherNotes || 'تم تسجيل تسميع جديد لابنك.' });
    }
    return jsonOk({ record }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
