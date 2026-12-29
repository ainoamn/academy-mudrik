import { describe, expect, it } from 'vitest';
import { createHmac } from 'crypto';
import { ManualPaymentGateway } from '../lib/payments/manual';

describe('payment webhook verification', () => {
  it('accepts a valid signature and rejects a tampered one', async () => {
    process.env.PAYMENT_WEBHOOK_SECRET = 'test-secret';
    const gateway = new ManualPaymentGateway();
    const body = JSON.stringify({ eventId: 'evt_1', reference: 'PAY-1', status: 'SUCCEEDED' });
    const signature = createHmac('sha256', 'test-secret').update(body).digest('hex');
    expect(await gateway.verifyWebhook(body, signature)).toBe(true);
    expect(await gateway.verifyWebhook(body, 'bad')).toBe(false);
    expect(await gateway.verifyWebhook(body, null)).toBe(false);
  });
});
