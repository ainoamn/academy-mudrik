import { prisma } from '../prisma';
import { sha256 } from '../crypto';
import { AppError } from '../http';

export async function applyPaymentWebhook(rawBody: string) {
  const payload = JSON.parse(rawBody) as { eventId: string; reference: string; status: 'SUCCEEDED' | 'FAILED' };
  if (!payload.eventId || !payload.reference) throw new AppError(400, 'INVALID_PAYLOAD', 'بيانات الإشعار ناقصة.');

  const existing = await prisma.paymentWebhookEvent.findUnique({
    where: { provider_eventId: { provider: 'MANUAL', eventId: payload.eventId } },
  });
  if (existing) return { duplicate: true };

  const payment = await prisma.payment.findFirst({
    where: { OR: [{ reference: payload.reference }, { providerPaymentId: payload.reference }] },
  });
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'عملية الدفع غير موجودة.');

  await prisma.$transaction(async (tx) => {
    await tx.paymentWebhookEvent.create({
      data: {
        provider: 'MANUAL',
        eventId: payload.eventId,
        payloadHash: sha256(rawBody),
        result: payload.status,
      },
    });
    if (payload.status === 'SUCCEEDED') {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'SUCCEEDED', paidAt: new Date() } });
      if (payment.invoiceId) {
        await tx.invoice.update({ where: { id: payment.invoiceId }, data: { status: 'PAID', paidAt: new Date() } });
        const invoice = await tx.invoice.findUnique({ where: { id: payment.invoiceId }, include: { items: true } });
        if (invoice?.studentId) {
          for (const item of invoice.items) {
            if (!item.courseId) continue;
            await tx.courseEnrollment.updateMany({
              where: { studentId: invoice.studentId, courseId: item.courseId },
              data: { status: 'ACTIVE' },
            });
            const enrollment = await tx.courseEnrollment.findUnique({
              where: { studentId_courseId: { studentId: invoice.studentId, courseId: item.courseId } },
            });
            if (enrollment) {
              await tx.subscription.upsert({
                where: { courseEnrollmentId: enrollment.id },
                update: { status: 'ACTIVE', startsAt: new Date() },
                create: {
                  studentId: invoice.studentId,
                  courseEnrollmentId: enrollment.id,
                  status: 'ACTIVE',
                  amount: item.lineTotal,
                  startsAt: new Date(),
                },
              });
            }
          }
        }
      }
    } else {
      await tx.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
    }
  });

  return { duplicate: false };
}
