import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canManageFinance } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';

export async function GET() {
  try {
    const user = await requireUser();
    if (user.role === 'PARENT') {
      const invoices = await prisma.invoice.findMany({
        where: { payerId: user.id },
        include: { items: true, student: { include: { user: true } }, payments: true },
        orderBy: { createdAt: 'desc' },
      });
      const subscriptions = await prisma.subscription.findMany({
        where: { student: { parentLinks: { some: { parent: { userId: user.id }, isVerified: true } } } },
        include: { student: { include: { user: true } }, courseEnrollment: { include: { course: true } } },
      });
      return jsonOk({ invoices, subscriptions });
    }
    if (!canManageFinance(user.role) && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية السجلات المالية.');
    }
    const [invoices, payments, subscriptions, payouts] = await Promise.all([
      prisma.invoice.findMany({ include: { student: { include: { user: true } }, payer: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.payment.findMany({ include: { student: { include: { user: true } }, payer: true }, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.subscription.findMany({ include: { student: { include: { user: true } }, courseEnrollment: { include: { course: true } } }, take: 100 }),
      prisma.teacherPayout.findMany({ include: { teacherUser: true, contract: true }, orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    return jsonOk({ invoices, payments, subscriptions, payouts });
  } catch (error) {
    return jsonError(error);
  }
}
