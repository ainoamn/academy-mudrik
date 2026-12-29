import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canManageUsers } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';

export async function GET() {
  try {
    const user = await requireUser();
    if (!canManageUsers(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة المستخدمين.');
    const users = await prisma.user.findMany({
      select: { id: true, fullName: true, phone: true, email: true, role: true, status: true, lastLoginAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return jsonOk({ users });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const actor = await requireUser();
    if (!canManageUsers(actor.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية إدارة المستخدمين.');
    const { id, status, role } = await request.json();
    const updated = await prisma.user.update({
      where: { id },
      data: { status, role },
      select: { id: true, status: true, role: true },
    });
    return jsonOk({ user: updated });
  } catch (error) {
    return jsonError(error);
  }
}
