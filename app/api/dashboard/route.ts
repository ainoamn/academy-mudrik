import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';
import { getParentChildren } from '@/lib/access';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'PARENT') {
      const parent = await getParentChildren(user);
      const children = parent?.children.map((link) => link.student) ?? [];
      const studentIds = children.map((c) => c.id);
      const attendance = await prisma.attendance.findMany({ where: { studentId: { in: studentIds } } });
      const present = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
      const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Muscat' }));
      const todayKey = today.toISOString().slice(0, 10);
      const [wird, warnings] = await Promise.all([
        prisma.dailyWird.findMany({ where: { studentId: { in: studentIds } }, orderBy: { wirdDate: 'desc' } }),
        prisma.behaviorEvent.findMany({ where: { studentId: { in: studentIds }, resolvedAt: null, type: { in: ['WARNING', 'DISCIPLINARY_ACTION'] } } }),
      ]);
      return jsonOk({
        role: user.role,
        name: user.fullName,
        children: children.map((child) => ({
          id: child.id,
          name: child.user.fullName,
          level: child.currentLevel?.name,
          academicStatus: child.academicStatus,
          groups: child.enrollments.map((e) => e.group.name),
          schedules: child.enrollments.flatMap((e) => e.group.schedules.map((s) => ({ group: e.group.name, dayOfWeek: s.dayOfWeek, startTime: s.startTime, roomCode: e.group.videoRooms?.[0]?.roomCode }))),
          wirdToday: wird.some((row) => row.studentId === child.id && row.wirdDate.toISOString().slice(0, 10) === todayKey && row.status === 'COMPLETED'),
          warnings: warnings.filter((row) => row.studentId === child.id).length,
        })),
        metrics: {
          children: children.length,
          attendanceRate: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
          pendingWird: children.filter((child) => !wird.some((row) => row.studentId === child.id && row.wirdDate.toISOString().slice(0, 10) === todayKey && row.status === 'COMPLETED')).length,
          openWarnings: warnings.length,
        },
      });
    }

    if (user.role === 'TEACHER') {
      const groups = await prisma.learningGroup.findMany({
        where: { teacherId: user.id },
        include: { enrollments: { include: { student: { include: { user: { select: publicUserSelect } } } } }, sessions: { orderBy: { scheduledAt: 'desc' }, take: 5, include: { attendance: true } } },
      });
      const studentCount = new Set(groups.flatMap((g) => g.enrollments.map((e) => e.studentId))).size;
      const todaySession = groups.flatMap((g) => g.sessions)[0];
      return jsonOk({ role: user.role, name: user.fullName, groups, studentCount, todaySession });
    }

    const [students, teachers, groups, pendingRequests, payments, rewards] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.teacherProfile.count(),
      prisma.learningGroup.count({ where: { status: 'ACTIVE' } }),
      prisma.enrollmentRequest.findMany({ where: { status: { in: ['NEW', 'UNDER_REVIEW'] } }, include: { program: true }, orderBy: { submittedAt: 'desc' }, take: 20 }),
      prisma.payment.findMany({ orderBy: { createdAt: 'desc' }, take: 20, include: { student: { include: { user: { select: publicUserSelect } } }, invoice: true } }),
      prisma.rewardEvent.count(),
    ]);
    return jsonOk({
      role: user.role,
      name: user.fullName,
      metrics: { students, teachers, groups, pendingRequests: pendingRequests.length, rewards },
      pendingRequests,
      payments,
    });
  } catch (error) {
    return jsonError(error);
  }
}
