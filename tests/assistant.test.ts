import { describe, expect, it } from 'vitest';
import { answerFromKnowledge } from '../lib/assistant';
import { omrToBaisa } from '../lib/payments/thawani';
import { translate } from '../lib/i18n/messages';

describe('assistant and locale helpers', () => {
  it('answers registration questions in Arabic and English', () => {
    expect(answerFromKnowledge('كيف أسجل في الأكاديمية؟', 'ar')).toContain('طلب الالتحاق');
    expect(answerFromKnowledge('How do I register?', 'en')).toContain('admission');
  });

  it('converts OMR to baisa and translates the academy name', () => {
    expect(omrToBaisa('18.000')).toBe(18000);
    expect(translate('en', 'academy')).toBe('Academy Mudrik');
  });
});
