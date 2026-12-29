import { createHmac } from 'crypto';
import type { PaymentGateway, PaymentIntentInput, PaymentIntentResult } from './types';

export class ManualPaymentGateway implements PaymentGateway {
  async createCheckout(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return {
      providerReference: `MANUAL-${input.reference}`,
      checkoutUrl: `${appUrl}/parent/fees?invoice=${encodeURIComponent(input.reference)}&pending=1`,
    };
  }

  async verifyWebhook(rawBody: string, signature: string | null): Promise<boolean> {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (!secret || !signature) return false;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected === signature;
  }
}
