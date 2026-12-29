import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { assertParentOwnsStudent, getStudentForUser } from '@/lib/access';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { sequentialCode } from '@/lib/ids';
import { getPaymentGateway } from '@/lib/payments/gateway';

export async function POST(request: Request) {
  try {
    const user = await requireUser(['PARENT', 'STUDENT', 'ADMIN', 'SUPER_ADMIN']);
    const { courseId, studentId } = await request.json();
    const course = await prisma.course.findUnique({ where: { id: courseId }, include: { enrollments: true } });
    if (!course || course.status !== 'OPEN') throw new AppError(400, 'COURSE_UNAVAILABLE', 'الكورس غير متاح للتسجيل.');

    const student = user.role === 'STUDENT'
      ? await getStudentForUser(user)
      : await prisma.studentProfile.findUnique({ where: { id: studentId } });
    if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'الطالب غير موجود.');
    await assertParentOwnsStudent(user, student.id);

    const activeCount = course.enrollments.filter((e) => e.status === 'ACTIVE' || e.status === 'PENDING').length;
    if (course.capacity && activeCount >= course.capacity) {
      await prisma.waitlistEntry.upsert({
        where: { courseId_studentId: { courseId: course.id, studentId: student.id } },
        update: {},
        create: { courseId: course.id, studentId: student.id, position: activeCount + 1 },
      });
      throw new AppError(409, 'COURSE_FULL', 'اكتملت المقاعد وتمت إضافة الطالب إلى قائمة الانتظار.');
    }

    const enrollment = await prisma.courseEnrollment.upsert({
      where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
      update: {},
      create: {
        studentId: student.id,
        courseId: course.id,
        status: course.feeType === 'PAID' ? 'PENDING' : 'ACTIVE',
        feeTypeAtEnrollment: course.feeType,
        priceAtEnrollment: course.price,
      },
    });

    if (course.feeType !== 'PAID') {
      return jsonOk({ enrollment, paymentRequired: false });
    }

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: sequentialCode('INV'),
        payerId: user.id,
        studentId: student.id,
        status: 'ISSUED',
        subtotal: course.price,
        total: course.price,
        dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        items: { create: [{ courseId: course.id, description: course.title, unitAmount: course.price, lineTotal: course.price }] },
      },
    });
    const payment = await prisma.payment.create({
      data: {
        reference: sequentialCode('PAY'),
        payerId: user.id,
        studentId: student.id,
        invoiceId: invoice.id,
        provider: 'MANUAL',
        status: 'PENDING',
        amount: course.price,
      },
    });
    const checkout = await getPaymentGateway().createCheckout({
      reference: payment.reference,
      amount: course.price.toString(),
      currency: 'OMR',
      description: course.title,
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/parent/fees`,
      webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook`,
      customerReference: user.id,
    });
    await prisma.payment.update({ where: { id: payment.id }, data: { checkoutUrl: checkout.checkoutUrl, providerPaymentId: checkout.providerReference } });
    return jsonOk({ enrollment, paymentRequired: true, invoice, checkoutUrl: checkout.checkoutUrl });
  } catch (error) {
    return jsonError(error);
  }
}
