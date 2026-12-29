import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics } from '@/lib/permissions';
import { sequentialCode } from '@/lib/ids';
import { publicUserSelect } from '@/lib/safe-user';
import { isStaff } from '@/lib/permissions';

export async function GET() {
  try {
    const user = await requireUser();
    const where =
      user.role === 'TEACHER'
        ? { teacherId: user.id }
        : user.role === 'STUDENT'
          ? { enrollments: { some: { student: { userId: user.id }, status: 'ACTIVE' as const } } }
          : user.role === 'PARENT'
            ? { enrollments: { some: { student: { parentLinks: { some: { isVerified: true, parent: { userId: user.id } } } } } } }
            : isStaff(user.role) || user.role === 'ACADEMIC_SUPERVISOR'
              ? {}
              : { id: '__none__' };
    const groups = await prisma.learningGroup.findMany({
      where,
      include: {
        teacher: { select: publicUserSelect },
        program: true,
        learningLevel: true,
        enrollments: { include: { student: { include: { user: { select: publicUserSelect } } } } },
        schedules: true,
        videoRooms: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return jsonOk({ groups });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إنشاء الحلقات.');
    const body = await request.json();
    const group = await prisma.learningGroup.create({
      data: {
        code: sequentialCode('GR'),
        name: body.name,
        programId: body.programId,
        teacherId: body.teacherId,
        levelId: body.levelId,
        capacity: body.capacity ?? 10,
        isPublic: Boolean(body.isPublic),
        status: 'ACTIVE',
      },
    });
    return jsonOk({ group }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
