import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const certificate = await prisma.certificate.findUnique({
      where: { verificationCode: code },
      include: { student: { include: { user: true } } },
    });
    if (!certificate || certificate.status !== 'ISSUED') throw new AppError(404, 'NOT_FOUND', 'الشهادة غير موجودة أو غير صادرة.');
    return jsonOk({
      certificateNo: certificate.certificateNo,
      title: certificate.title,
      studentName: certificate.student.user.fullName,
      issuedAt: certificate.issuedAt,
      status: certificate.status,
    });
  } catch (error) {
    return jsonError(error);
  }
}
