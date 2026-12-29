import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { isStaff } from '@/lib/permissions';
import { notifyUser } from '@/lib/notifications';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!isStaff(user.role) && user.role !== 'TEACHER' && user.role !== 'ACADEMIC_SUPERVISOR') {
      throw new AppError(403, 'FORBIDDEN', 'الرد على التذاكر متاح لفريق الأكاديمية.');
    }
    const { id } = await params;
    const { staffReply, status } = await request.json();
    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: {
        staffReply,
        status: status || 'RESOLVED',
        repliedById: user.id,
        repliedAt: new Date(),
      },
    });
    await notifyUser({ userId: ticket.createdById, title: 'رد على طلب الدعم', body: staffReply || 'تم تحديث طلبك.' });
    return jsonOk({ ticket });
  } catch (error) {
    return jsonError(error);
  }
}
