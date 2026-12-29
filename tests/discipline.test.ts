import { describe, expect, it } from 'vitest';
import { addDaysKey, formatSchedule, muscatDateKey, periodLabel } from '../lib/muscat';
import { linkPin } from '../lib/ids';
import { parseBody, linkChildSchema, wirdSchema } from '../lib/validation';
import { formatPortion, surahName } from '../lib/surahs';

describe('daily operations helpers', () => {
  it('labels morning and evening sessions', () => {
    expect(periodLabel('08:30')).toBe('ص');
    expect(periodLabel('16:30')).toBe('م');
    expect(formatSchedule(0, '16:30')).toContain('الأحد');
  });

  it('keeps muscat date keys stable across day offsets', () => {
    const today = muscatDateKey(new Date('2026-12-29T10:00:00.000Z'));
    expect(addDaysKey(today, -2) < today).toBe(true);
  });

  it('generates a six digit link pin', () => {
    expect(linkPin()).toMatch(/^\d{6}$/);
  });

  it('validates child linking and daily wird payloads', () => {
    expect(parseBody(linkChildSchema, { studentCode: 'ST-0001', linkPin: '482915' }).linkPin).toBe('482915');
    expect(() => parseBody(wirdSchema, { newPortion: '' })).not.toThrow();
  });

  it('formats surah portions in Arabic', () => {
    expect(surahName(68)).toBe('القلم');
    expect(formatPortion(68, 1, 5)).toContain('القلم');
  });
});
