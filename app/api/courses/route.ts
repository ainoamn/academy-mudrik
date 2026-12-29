import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canManageAcademics } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { sequentialCode } from '@/lib/ids';

export async function GET() {
  try {
    const courses = await prisma.course.findMany({ include: { level: true, enrollments: true }, orderBy: { createdAt: 'desc' } });
    return jsonOk({ courses });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageAcademics(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة الكورسات.');
    const body = await request.json();
    const feeType = body.feeType === 'مدفوع' || body.feeType === 'PAID' ? 'PAID' : body.feeType === 'منحة' || body.feeType === 'SCHOLARSHIP' ? 'SCHOLARSHIP' : 'FREE';
    const course = await prisma.course.create({
      data: {
        code: body.code || sequentialCode('CR'),
        title: body.title,
        description: body.description,
        feeType,
        price: feeType === 'PAID' ? body.price || 0 : 0,
        status: 'OPEN',
        capacity: body.capacity,
        minAge: body.minAge,
        maxAge: body.maxAge,
        levelId: body.levelId,
      },
    });
    return jsonOk({ course }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
