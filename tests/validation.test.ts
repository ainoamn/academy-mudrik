import { describe, expect, it } from 'vitest';
import { admissionSchema, loginSchema, parseBody } from '../lib/validation';

describe('validation', () => {
  it('accepts a valid login payload', () => {
    expect(parseBody(loginSchema, { identifier: '90000001', password: 'secret' }).identifier).toBe('90000001');
  });

  it('rejects an incomplete admission request', () => {
    expect(() => parseBody(admissionSchema, { studentName: 'س' })).toThrow();
  });
});
