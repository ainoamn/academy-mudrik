import { createHmac } from 'crypto';
import type { PaymentGateway, PaymentIntentInput, PaymentIntentResult } from './types';

function thawaniBase() {
  return process.env.THAWANI_API_BASE || 'https://checkout.thawani.om/api/v1';
}

function thawaniPayBase() {
  return process.env.THAWANI_PAY_BASE || 'https://checkout.thawani.om';
}

export function omrToBaisa(amount: string) {
  return Math.round(Number(amount) * 1000);
}

export class ThawaniPaymentGateway implements PaymentGateway {
  async createCheckout(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const secret = process.env.THAWANI_API_KEY;
    const publishable = process.env.THAWANI_PUBLISHABLE_KEY;
    if (!secret || !publishable) throw new Error('Thawani keys are not configured.');
    const response = await fetch(`${thawaniBase()}/checkout/session`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'thawani-api-key': secret },
      body: JSON.stringify({
        client_reference_id: input.reference,
        mode: 'payment',
        products: [{ name: input.description.slice(0, 40), quantity: 1, unit_amount: omrToBaisa(input.amount) }],
        success_url: input.returnUrl,
        cancel_url: input.returnUrl,
        metadata: { customer: input.customerReference, webhook: input.webhookUrl },
      }),
    });
    const payload = await response.json() as { data?: { session_id?: string }; description?: string };
    const sessionId = payload.data?.session_id;
    if (!response.ok || !sessionId) throw new Error(payload.description || 'Thawani checkout failed.');
    return {
      providerReference: sessionId,
      checkoutUrl: `${thawaniPayBase()}/pay/${sessionId}?key=${encodeURIComponent(publishable)}`,
    };
  }

  async verifyWebhook(rawBody: string, signature: string | null): Promise<boolean> {
    const secret = process.env.THAWANI_WEBHOOK_SECRET || process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || !signature) return false;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected === signature;
  }
}
