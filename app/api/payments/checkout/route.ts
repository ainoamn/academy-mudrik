import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { activePaymentProvider, getPaymentGateway } from '@/lib/payments/gateway';
import { sequentialCode } from '@/lib/ids';

export async function POST(request: Request) {
  try {
    const user = await requireUser(['PARENT', 'ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER']);
    const { invoiceId } = await request.json();
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { items: true } });
    if (!invoice) throw new AppError(404, 'NOT_FOUND', 'الفاتورة غير موجودة.');
    if (user.role === 'PARENT' && invoice.payerId !== user.id) throw new AppError(403, 'FORBIDDEN', 'لا يمكنك دفع فاتورة لا تخصك.');
    if (invoice.status === 'PAID') throw new AppError(400, 'ALREADY_PAID', 'الفاتورة مدفوعة مسبقاً.');

    const payment = await prisma.payment.create({
      data: {
        reference: sequentialCode('PAY'),
        payerId: invoice.payerId,
        studentId: invoice.studentId,
        invoiceId: invoice.id,
        subscriptionId: invoice.subscriptionId,
        provider: activePaymentProvider(),
        status: 'PENDING',
        amount: invoice.total,
      },
    });
    const checkout = await getPaymentGateway().createCheckout({
      reference: payment.reference,
      amount: invoice.total.toString(),
      currency: 'OMR',
      description: invoice.items[0]?.description || invoice.invoiceNumber,
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/parent/fees`,
      webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook`,
      customerReference: user.id,
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { checkoutUrl: checkout.checkoutUrl, providerPaymentId: checkout.providerReference },
    });
    return jsonOk({ payment, checkoutUrl: checkout.checkoutUrl });
  } catch (error) {
    return jsonError(error);
  }
}
