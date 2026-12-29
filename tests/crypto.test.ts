import { describe, expect, it } from 'vitest';
import { hashPassword, sha256, verifyPassword } from '../lib/crypto';

describe('crypto', () => {
  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('AcademyZ#2026');
    expect(hash).not.toContain('AcademyZ#2026');
    expect(await verifyPassword('AcademyZ#2026', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });

  it('creates stable sha256 hashes', () => {
    expect(sha256('token')).toHaveLength(64);
    expect(sha256('token')).toBe(sha256('token'));
  });
});
