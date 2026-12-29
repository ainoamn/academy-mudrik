import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics, isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!isStaff(user.role) && !canManageAcademics(user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية التقارير.');
    }
    const format = new URL(request.url).searchParams.get('format');
    const [students, teachers, groups, pendingAdmissions, openWarnings, pendingHomework, issuedCertificates, attendance] = await Promise.all([
      prisma.studentProfile.count(),
      prisma.teacherProfile.count({ where: { approvedAt: { not: null } } }),
      prisma.learningGroup.count({ where: { status: 'ACTIVE' } }),
      prisma.enrollmentRequest.count({ where: { status: { in: ['NEW', 'UNDER_REVIEW'] } } }),
      prisma.behaviorEvent.count({ where: { resolvedAt: null, type: { in: ['WARNING', 'DISCIPLINARY_ACTION'] } } }),
      prisma.homework.count({ where: { status: { in: ['ASSIGNED', 'LATE'] } } }),
      prisma.certificate.count({ where: { status: 'ISSUED' } }),
      prisma.attendance.findMany({ select: { status: true } }),
    ]);
    const present = attendance.filter((row) => row.status === 'PRESENT' || row.status === 'LATE').length;
    const attendanceRate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;
    const rows = await prisma.studentProfile.findMany({
      include: {
        user: { select: publicUserSelect },
        currentLevel: true,
        enrollments: { where: { status: 'ACTIVE' }, include: { group: true } },
      },
      take: 300,
      orderBy: { createdAt: 'desc' },
    });
    const payload = {
      metrics: { students, teachers, groups, pendingAdmissions, openWarnings, pendingHomework, issuedCertificates, attendanceRate },
      students: rows.map((row) => ({
        code: row.studentCode,
        name: row.user.fullName,
        level: row.currentLevel?.name || '',
        status: row.academicStatus,
        groups: row.enrollments.map((item) => item.group.name).join(' | '),
      })),
    };
    if (format === 'csv' || format === 'xls') {
      const header = 'code,name,level,status,groups';
      const body = payload.students.map((row) => [row.code, row.name, row.level, row.status, row.groups].map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
      if (format === 'xls') {
        const rows = payload.students.map((row) => `<tr><td>${row.code}</td><td>${row.name}</td><td>${row.level}</td><td>${row.status}</td><td>${row.groups}</td></tr>`).join('');
        return new Response(`<html><head><meta charset="utf-8" /></head><body><table><tr><th>code</th><th>name</th><th>level</th><th>status</th><th>groups</th></tr>${rows}</table></body></html>`, {
          headers: {
            'content-type': 'application/vnd.ms-excel; charset=utf-8',
            'content-disposition': 'attachment; filename="academy-mudrik-students.xls"',
          },
        });
      }
      return new Response(`\uFEFF${header}\n${body}`, {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="academy-mudrik-students.csv"',
        },
      });
    }
    return jsonOk(payload);
  } catch (error) {
    return jsonError(error);
  }
}
