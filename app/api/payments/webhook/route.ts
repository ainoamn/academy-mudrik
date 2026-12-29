import { jsonError, jsonOk, AppError } from '@/lib/http';
import { getPaymentGateway } from '@/lib/payments/gateway';
import { applyPaymentWebhook } from '@/lib/payments/confirm';

function normalizePayload(rawBody: string) {
  const payload = JSON.parse(rawBody) as Record<string, unknown>;
  if (payload.eventId && payload.reference) return rawBody;
  const data = (payload.data || payload) as Record<string, unknown>;
  const sessionId = String(data.session_id || data.sessionId || '');
  const reference = String(data.client_reference_id || data.clientReferenceId || '');
  const paid = String(data.payment_status || data.paymentStatus || payload.event_type || '').toLowerCase();
  if (!sessionId && !reference) return rawBody;
  return JSON.stringify({
    eventId: String(payload.event_id || payload.id || sessionId || reference),
    reference: reference || sessionId,
    status: paid.includes('paid') || paid.includes('success') || paid.includes('completed') ? 'SUCCEEDED' : 'FAILED',
    providerPaymentId: sessionId,
  });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-academy-signature')
      || request.headers.get('x-webhook-signature')
      || request.headers.get('thawani-signature');
    const valid = await getPaymentGateway().verifyWebhook(rawBody, signature);
    if (!valid) throw new AppError(401, 'INVALID_SIGNATURE', 'توقيع إشعار الدفع غير صالح.');
    const result = await applyPaymentWebhook(normalizePayload(rawBody));
    return jsonOk({ ok: true, duplicate: result.duplicate });
  } catch (error) {
    return jsonError(error);
  }
}
