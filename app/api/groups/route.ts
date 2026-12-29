import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageAcademics } from '@/lib/permissions';
import { sequentialCode } from '@/lib/ids';

export async function GET() {
  try {
    const user = await requireUser();
    const where = user.role === 'TEACHER' ? { teacherId: user.id } : {};
    const groups = await prisma.learningGroup.findMany({
      where,
      include: { teacher: true, program: true, learningLevel: true, enrollments: { include: { student: { include: { user: true } } } }, schedules: true, videoRooms: true },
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
