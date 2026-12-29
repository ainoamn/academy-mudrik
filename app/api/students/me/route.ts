import { requireUser } from '@/lib/auth';
import { getStudentForUser } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk } from '@/lib/http';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser(['STUDENT']);
    const student = await getStudentForUser(user);
    const [records, attendance, rewards, groups, plan, assessments, homework, placements, certificates, warnings] = await Promise.all([
      prisma.memorizationRecord.findMany({ where: { studentId: student.id }, orderBy: { recordedAt: 'desc' }, take: 20 }),
      prisma.attendance.findMany({ where: { studentId: student.id }, include: { session: true }, orderBy: { markedAt: 'desc' }, take: 20 }),
      prisma.rewardEvent.findMany({ where: { studentId: student.id }, orderBy: { awardedAt: 'desc' } }),
      prisma.enrollment.findMany({
        where: { studentId: student.id, status: 'ACTIVE' },
        include: { group: { include: { teacher: { select: publicUserSelect }, schedules: true, videoRooms: true, program: true, learningLevel: true, enrollments: true } } },
      }),
      prisma.memorizationPlan.findFirst({ where: { studentId: student.id }, orderBy: { weekStart: 'desc' } }),
      prisma.assessment.findMany({ where: { studentId: student.id, isPublished: true }, orderBy: { assessedAt: 'desc' }, take: 10 }),
      prisma.homework.findMany({ where: { studentId: student.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.levelPlacement.findMany({ where: { studentId: student.id }, include: { requestedLevel: true, recommendedLevel: true, approvedLevel: true }, orderBy: { createdAt: 'desc' } }),
      prisma.certificate.findMany({ where: { studentId: student.id, status: 'ISSUED' }, orderBy: { issuedAt: 'desc' } }),
      prisma.behaviorEvent.findMany({ where: { studentId: student.id, resolvedAt: null }, orderBy: { createdAt: 'desc' }, take: 10 }),
    ]);
    const present = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
    return jsonOk({
      student: {
        id: student.id,
        name: student.user.fullName,
        code: student.studentCode,
        linkPin: student.linkPin,
        academicStatus: student.academicStatus,
        currentLevel: student.currentLevel,
        requestedLevel: student.requestedLevel,
      },
      metrics: {
        surahCount: new Set(records.map((r) => r.surahNumber)).size,
        attendanceRate: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
        planProgress: plan?.progressPct ?? 0,
        achievements: rewards.length,
      },
      records,
      rewards,
      groups,
      plan,
      assessments,
      homework,
      placements,
      certificates,
      warnings,
      attendance,
      lastRecord: records[0] || null,
      points: rewards.reduce((sum, item) => sum + item.points, 0),
    });
  } catch (error) {
    return jsonError(error);
  }
}
