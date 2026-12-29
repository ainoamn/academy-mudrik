import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canManageAcademics } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { sequentialCode } from '@/lib/ids';

export async function GET() {
  try {
    const levels = await prisma.learningLevel.findMany({ orderBy: { sequence: 'asc' } });
    return jsonOk({ levels });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة المستويات.');
    const body = await request.json();
    const count = await prisma.learningLevel.count();
    const level = await prisma.learningLevel.create({
      data: {
        code: body.code || sequentialCode('LV'),
        name: body.name,
        description: body.description,
        sequence: body.sequence ?? count + 1,
        status: body.status || 'ACTIVE',
        requiresAssessment: body.requiresAssessment ?? true,
        passingScore: body.passingScore,
      },
    });
    return jsonOk({ level }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
