import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError, getClientIp } from '@/lib/http';
import { enforceRateLimit } from '@/lib/rate-limit';

const STATUS_AR: Record<string, string> = {
  NEW: 'مستلم',
  UNDER_REVIEW: 'قيد المراجعة',
  NEEDS_ASSESSMENT: 'بانتظار التقييم',
  ACCEPTED: 'مقبول',
  REJECTED: 'مرفوض',
  CANCELLED: 'ملغى',
};

export async function GET(request: Request) {
  try {
    await enforceRateLimit(`admission-status:${getClientIp(request)}`, 20, 60 * 60 * 1000);
    const url = new URL(request.url);
    const requestNumber = url.searchParams.get('requestNumber')?.trim();
    const phone = url.searchParams.get('phone')?.trim();
    if (!requestNumber || !phone) throw new AppError(400, 'VALIDATION_ERROR', 'أدخل رقم الطلب ورقم هاتف ولي الأمر.');
    const requestRow = await prisma.enrollmentRequest.findUnique({
      where: { requestNumber },
      include: { program: true, desiredLevel: true },
    });
    if (!requestRow || requestRow.guardianPhone !== phone) {
      throw new AppError(404, 'NOT_FOUND', 'لم يُعثر على طلب مطابق لهذه البيانات.');
    }
    return jsonOk({
      requestNumber: requestRow.requestNumber,
      studentName: requestRow.studentName,
      status: requestRow.status,
      statusLabel: STATUS_AR[requestRow.status] || requestRow.status,
      program: requestRow.program?.name,
      level: requestRow.desiredLevel?.name,
      submittedAt: requestRow.submittedAt,
      reviewNotes: requestRow.status === 'REJECTED' || requestRow.status === 'NEEDS_ASSESSMENT' ? requestRow.reviewNotes : undefined,
    });
  } catch (error) {
    return jsonError(error);
  }
}
