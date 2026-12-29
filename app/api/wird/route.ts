import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { parseBody, wirdSchema } from '@/lib/validation';
import { resolveAccessibleStudent } from '@/lib/family';
import { muscatDate, muscatDateKey } from '@/lib/muscat';
import { evaluateWirdDiscipline } from '@/lib/discipline';
import { notifyUser } from '@/lib/notifications';
import { isStaff } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const studentId = new URL(request.url).searchParams.get('studentId');
    if (user.role === 'TEACHER' || isStaff(user.role)) {
      const records = await prisma.dailyWird.findMany({
        where: user.role === 'TEACHER'
          ? { student: { enrollments: { some: { status: 'ACTIVE', group: { teacherId: user.id } } } } }
          : studentId ? { studentId } : {},
        include: { student: { include: { user: true } }, companion: { include: { user: true } } },
        orderBy: { wirdDate: 'desc' },
        take: 80,
      });
      return jsonOk({ records, today: muscatDateKey() });
    }
    const student = await resolveAccessibleStudent(user, studentId);
    await evaluateWirdDiscipline(student.id);
    const records = await prisma.dailyWird.findMany({
      where: { studentId: student.id },
      include: { companion: { include: { user: true } } },
      orderBy: { wirdDate: 'desc' },
      take: 21,
    });
    const pair = await prisma.companionPair.findFirst({
      where: { studentId: student.id, status: 'ACTIVE' },
      include: { companion: { include: { user: true } }, group: true },
    });
    return jsonOk({ records, today: muscatDateKey(), pair, student: { id: student.id, name: student.user.fullName, linkPin: student.linkPin } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['STUDENT', 'PARENT']);
    const body = parseBody(wirdSchema, await request.json());
    const student = await resolveAccessibleStudent(user, body.studentId);
    if (!body.newPortion && !body.revisionPortion && !body.recitationPortion) {
      throw new AppError(400, 'WIRD_REQUIRED', 'سجّل الحفظ الجديد أو المراجعة أو التلاوة.');
    }
    const pair = await prisma.companionPair.findFirst({ where: { studentId: student.id, status: 'ACTIVE' } });
    if (pair && body.companionStudentId && body.companionStudentId !== pair.companionId && !body.companionAbsentExcused) {
      throw new AppError(400, 'COMPANION_MISMATCH', 'الرفيق المحدد لا يطابق رفيق التسميع الحالي.');
    }
    const today = muscatDate();
    const record = await prisma.dailyWird.upsert({
      where: { studentId_wirdDate: { studentId: student.id, wirdDate: today } },
      update: {
        newPortion: body.newPortion,
        revisionPortion: body.revisionPortion,
        recitationPortion: body.recitationPortion,
        companionStudentId: body.companionStudentId || pair?.companionId,
        recordedByUserId: user.id,
        notes: body.notes,
        status: 'COMPLETED',
        parentConfirmedAt: user.role === 'PARENT' ? new Date() : undefined,
      },
      create: {
        studentId: student.id,
        wirdDate: today,
        newPortion: body.newPortion,
        revisionPortion: body.revisionPortion,
        recitationPortion: body.recitationPortion,
        companionStudentId: body.companionStudentId || pair?.companionId,
        recordedByUserId: user.id,
        notes: body.notes,
        status: 'COMPLETED',
        parentConfirmedAt: user.role === 'PARENT' ? new Date() : undefined,
      },
    });
    await prisma.behaviorEvent.updateMany({
      where: { studentId: student.id, title: { contains: 'انقطاع الورد' }, resolvedAt: null },
      data: { resolvedAt: new Date() },
    });
    if (user.role === 'STUDENT') {
      const parents = await prisma.parentStudent.findMany({ where: { studentId: student.id, isVerified: true }, include: { parent: true } });
      for (const link of parents) {
        await notifyUser({ userId: link.parent.userId, title: 'تم تسجيل الورد اليومي', body: `سجّل ${student.user.fullName} ورده اليومي. يمكنك تأكيده من ملف الابن.` });
      }
    }
    return jsonOk({ record }, 201);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(['PARENT']);
    const { studentId, wirdId } = await request.json();
    const student = await resolveAccessibleStudent(user, studentId);
    const record = await prisma.dailyWird.update({
      where: { id: wirdId },
      data: { parentConfirmedAt: new Date() },
    });
    if (record.studentId !== student.id) throw new AppError(403, 'FORBIDDEN', 'لا يمكن تأكيد ورد طالب آخر.');
    return jsonOk({ record });
  } catch (error) {
    return jsonError(error);
  }
}
