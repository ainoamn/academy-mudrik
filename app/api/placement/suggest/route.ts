import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية التسكين.');
    const students = await prisma.studentProfile.findMany({
      where: { academicStatus: { not: 'EXCLUDED' } },
      include: {
        user: { select: publicUserSelect },
        currentLevel: true,
        enrollments: { where: { status: 'ACTIVE' } },
      },
      take: 200,
    });
    const groups = await prisma.learningGroup.findMany({
      where: { status: 'ACTIVE' },
      include: { learningLevel: true, enrollments: { where: { status: 'ACTIVE' } }, teacher: { select: publicUserSelect } },
    });
    const suggestions = students
      .filter((student) => student.enrollments.length === 0 && student.currentLevelId)
      .map((student) => {
        const matches = groups
          .filter((group) => group.levelId === student.currentLevelId && group.enrollments.length < group.capacity)
          .map((group) => ({
            id: group.id,
            name: group.name,
            teacher: group.teacher.fullName,
            seats: group.capacity - group.enrollments.length,
            level: group.learningLevel?.name,
          }));
        return {
          studentId: student.id,
          name: student.user.fullName,
          code: student.studentCode,
          level: student.currentLevel?.name,
          matches,
        };
      });
    const pending = await prisma.levelPlacement.findMany({
      where: { status: { in: ['REQUESTED', 'SCHEDULED', 'ASSESSED', 'AWAITING_CONFIRMATION'] } },
      include: { student: { include: { user: { select: publicUserSelect } } }, requestedLevel: true, recommendedLevel: true },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return jsonOk({ suggestions, pending });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية التسكين.');
    const { studentId, groupId } = await request.json();
    const group = await prisma.learningGroup.findUnique({
      where: { id: groupId },
      include: { enrollments: { where: { status: 'ACTIVE' } } },
    });
    if (!group) throw new AppError(404, 'NOT_FOUND', 'الحلقة غير موجودة.');
    if (group.enrollments.length >= group.capacity) throw new AppError(400, 'GROUP_FULL', 'الحلقة مكتملة العدد.');
    const enrollment = await prisma.enrollment.upsert({
      where: { studentId_groupId: { studentId, groupId } },
      update: { status: 'ACTIVE' },
      create: { studentId, groupId, status: 'ACTIVE' },
    });
    return jsonOk({ enrollment }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
