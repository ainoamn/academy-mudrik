export type CurrencyCode = 'OMR';
export type PaymentIntentInput = {
  reference: string;
  amount: string;
  currency: CurrencyCode;
  description: string;
  returnUrl: string;
  webhookUrl: string;
  customerReference: string;
};
export type PaymentIntentResult = {
  providerReference: string;
  checkoutUrl: string;
};
export interface PaymentGateway {
  createCheckout(input: PaymentIntentInput): Promise<PaymentIntentResult>;
  verifyWebhook(rawBody: string, signature: string | null): Promise<boolean>;
}
