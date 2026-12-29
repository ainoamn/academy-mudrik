import { requireUser } from '@/lib/auth';
import { assertParentOwnsStudent } from '@/lib/access';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { publicUserSelect } from '@/lib/safe-user';
import { evaluateWirdDiscipline } from '@/lib/discipline';
import { muscatDateKey } from '@/lib/muscat';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(['PARENT', 'STUDENT', 'TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    const { id } = await params;
    await assertParentOwnsStudent(user, id);
    await evaluateWirdDiscipline(id);
    const student = await prisma.studentProfile.findUnique({
      where: { id },
      include: {
        user: { select: publicUserSelect },
        currentLevel: true,
        enrollments: { include: { group: { include: { teacher: { select: publicUserSelect }, schedules: true, videoRooms: true, program: true } } } },
      },
    });
    if (!student) throw new AppError(404, 'NOT_FOUND', 'ملف الطالب غير موجود.');
    const today = muscatDateKey();
    const [attendance, assessments, records, wird, warnings, excuses, rewards, plan, homework, certificates] = await Promise.all([
      prisma.attendance.findMany({ where: { studentId: id }, include: { session: { include: { group: true } } }, orderBy: { markedAt: 'desc' }, take: 20 }),
      prisma.assessment.findMany({ where: { studentId: id, isPublished: true }, orderBy: { assessedAt: 'desc' }, take: 20 }),
      prisma.memorizationRecord.findMany({ where: { studentId: id }, orderBy: { recordedAt: 'desc' }, take: 20 }),
      prisma.dailyWird.findMany({ where: { studentId: id }, orderBy: { wirdDate: 'desc' }, take: 14 }),
      prisma.behaviorEvent.findMany({ where: { studentId: id }, orderBy: { createdAt: 'desc' }, take: 20 }),
      prisma.excuseRequest.findMany({ where: { studentId: id }, orderBy: { createdAt: 'desc' }, take: 20 }),
      prisma.rewardEvent.findMany({ where: { studentId: id }, orderBy: { awardedAt: 'desc' }, take: 10 }),
      prisma.memorizationPlan.findFirst({ where: { studentId: id }, orderBy: { weekStart: 'desc' } }),
      prisma.homework.findMany({ where: { studentId: id }, orderBy: { createdAt: 'desc' }, take: 12 }),
      prisma.certificate.findMany({ where: { studentId: id, status: 'ISSUED' }, orderBy: { issuedAt: 'desc' } }),
    ]);
    const present = attendance.filter((row) => row.status === 'PRESENT' || row.status === 'LATE').length;
    return jsonOk({
      student: {
        id: student.id,
        name: student.user.fullName,
        code: student.studentCode,
        linkPin: user.role === 'STUDENT' || user.role === 'PARENT' ? student.linkPin : undefined,
        academicStatus: student.academicStatus,
        level: student.currentLevel?.name,
      },
      metrics: {
        attendanceRate: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
        openWarnings: warnings.filter((row) => !row.resolvedAt && (row.type === 'WARNING' || row.type === 'DISCIPLINARY_ACTION')).length,
        wirdToday: wird.some((row) => row.wirdDate.toISOString().slice(0, 10) === today && row.status === 'COMPLETED'),
      },
      groups: student.enrollments,
      attendance,
      assessments,
      records,
      wird,
      warnings,
      excuses,
      rewards,
      plan,
      homework,
      certificates,
    });
  } catch (error) {
    return jsonError(error);
  }
}
