import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics, isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';
import { getStudentForUser } from '@/lib/access';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const group = await prisma.learningGroup.findUnique({
      where: { id },
      include: {
        teacher: { select: publicUserSelect },
        program: true,
        learningLevel: true,
        schedules: { where: { isActive: true }, orderBy: { dayOfWeek: 'asc' } },
        videoRooms: true,
        materials: { where: { isPublished: true }, orderBy: { createdAt: 'desc' } },
        sessions: { orderBy: { scheduledAt: 'desc' }, take: 8, include: { attendance: true } },
        enrollments: {
          where: { status: 'ACTIVE' },
          include: { student: { include: { user: { select: publicUserSelect }, currentLevel: true } } },
        },
      },
    });
    if (!group) throw new AppError(404, 'NOT_FOUND', 'الحلقة غير موجودة.');

    let studentId: string | undefined;
    if (user.role === 'STUDENT') {
      const student = await getStudentForUser(user);
      if (!group.enrollments.some((row) => row.studentId === student.id)) {
        throw new AppError(403, 'FORBIDDEN', 'لست مسجلاً في هذه الحلقة.');
      }
      studentId = student.id;
    } else if (user.role === 'TEACHER' && group.teacherId !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'هذه الحلقة غير مسندة إليك.');
    } else if (user.role === 'PARENT') {
      const owned = await prisma.enrollment.findFirst({
        where: {
          groupId: id,
          status: 'ACTIVE',
          student: { parentLinks: { some: { isVerified: true, parent: { userId: user.id } } } },
        },
      });
      if (!owned) throw new AppError(403, 'FORBIDDEN', 'لا يوجد ابن مسجّل في هذه الحلقة.');
      studentId = owned.studentId;
    } else if (!isStaff(user.role) && !canManageAcademics(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية عرض هذه الحلقة.');
    }

    const [records, homework, attendance, warnings, assessments] = studentId
      ? await Promise.all([
          prisma.memorizationRecord.findMany({ where: { studentId }, orderBy: { recordedAt: 'desc' }, take: 12 }),
          prisma.homework.findMany({ where: { studentId }, orderBy: { createdAt: 'desc' }, take: 12 }),
          prisma.attendance.findMany({
            where: { studentId, session: { groupId: id } },
            include: { session: true },
            orderBy: { markedAt: 'desc' },
            take: 12,
          }),
          prisma.behaviorEvent.findMany({ where: { studentId, resolvedAt: null }, orderBy: { createdAt: 'desc' }, take: 8 }),
          prisma.assessment.findMany({ where: { studentId, isPublished: true }, orderBy: { assessedAt: 'desc' }, take: 8 }),
        ])
      : [[], [], [], [], []];

    return jsonOk({
      group,
      studentId,
      records,
      homework,
      attendance,
      warnings,
      assessments,
      lastRecord: records[0] || null,
      nextSchedule: group.schedules[0] || null,
    });
  } catch (error) {
    return jsonError(error);
  }
}
