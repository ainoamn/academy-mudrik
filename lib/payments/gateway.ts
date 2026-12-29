import type { PaymentGateway } from './types';
import { ManualPaymentGateway } from './manual';
import { ThawaniPaymentGateway } from './thawani';

class UnconfiguredPaymentGateway implements PaymentGateway {
  async createCheckout(): Promise<never> {
    throw new Error('Payment gateway is not configured.');
  }

  async verifyWebhook(): Promise<boolean> {
    return false;
  }
}

export function getPaymentGateway(): PaymentGateway {
  const provider = (process.env.PAYMENT_PROVIDER || 'manual').toLowerCase();
  if (provider === 'thawani' && process.env.THAWANI_API_KEY && process.env.THAWANI_PUBLISHABLE_KEY) {
    return new ThawaniPaymentGateway();
  }
  if (provider === 'manual' || provider === 'thawani' || provider === 'amwal_pay') {
    return new ManualPaymentGateway();
  }
  return new UnconfiguredPaymentGateway();
}

export function activePaymentProvider() {
  const provider = (process.env.PAYMENT_PROVIDER || 'manual').toLowerCase();
  if (provider === 'thawani' && process.env.THAWANI_API_KEY && process.env.THAWANI_PUBLISHABLE_KEY) return 'THAWANI' as const;
  return 'MANUAL' as const;
}
