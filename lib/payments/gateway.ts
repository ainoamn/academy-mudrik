import type { PaymentGateway } from './types';
import { ManualPaymentGateway } from './manual';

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
  if (provider === 'manual' || provider === 'thawani' || provider === 'amwal_pay') {
    // Hosted provider adapters remain behind this boundary. Until merchant keys
    // exist, checkout creates a pending invoice that finance can confirm.
    if (provider !== 'manual' && !process.env.THAWANI_API_KEY && !process.env.AMWALPAY_API_KEY) {
      return new ManualPaymentGateway();
    }
    return new ManualPaymentGateway();
  }
  return new UnconfiguredPaymentGateway();
}
