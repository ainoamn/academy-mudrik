import { jsonError, jsonOk, AppError } from '@/lib/http';
import { getPaymentGateway } from '@/lib/payments/gateway';
import { applyPaymentWebhook } from '@/lib/payments/confirm';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-academy-signature') || request.headers.get('x-webhook-signature');
    const valid = await getPaymentGateway().verifyWebhook(rawBody, signature);
    if (!valid) throw new AppError(401, 'INVALID_SIGNATURE', 'توقيع إشعار الدفع غير صالح.');
    const result = await applyPaymentWebhook(rawBody);
    return jsonOk({ ok: true, duplicate: result.duplicate });
  } catch (error) {
    return jsonError(error);
  }
}
