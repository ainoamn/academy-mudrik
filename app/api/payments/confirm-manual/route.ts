import { requireUser } from '@/lib/auth';
import { canManageFinance } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { applyPaymentWebhook } from '@/lib/payments/confirm';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!canManageFinance(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تأكيد المدفوعات.');
    const { reference } = await request.json();
    const payload = JSON.stringify({ eventId: `manual-${reference}`, reference, status: 'SUCCEEDED' });
    const result = await applyPaymentWebhook(payload);
    const payment = await prisma.payment.findUnique({ where: { reference } });
    return jsonOk({ payment, result });
  } catch (error) {
    return jsonError(error);
  }
}
