import { describe, expect, it } from 'vitest';
import { isSafeNextPath, safeReturnPath, sha256Base64Url } from '../lib/bhd/identity';

describe('bhd sso helpers', () => {
  it('accepts only relative return paths', () => {
    expect(isSafeNextPath('/student')).toBe(true);
    expect(isSafeNextPath('https://evil.example')).toBe(false);
    expect(isSafeNextPath('//evil.example')).toBe(false);
    expect(safeReturnPath('https://evil.example')).toBe('/');
  });

  it('builds S256 PKCE challenges', () => {
    expect(sha256Base64Url('verifier')).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});
