import { describe, expect, it } from 'vitest';
import { canManageFinance, canReviewTeachers, dashboardPath, portalRole } from '../lib/permissions';

describe('permissions', () => {
  it('routes each role to the correct portal', () => {
    expect(dashboardPath('PARENT')).toBe('/parent');
    expect(dashboardPath('STUDENT')).toBe('/student');
    expect(dashboardPath('TEACHER')).toBe('/teacher');
    expect(dashboardPath('SUPER_ADMIN')).toBe('/admin');
    expect(portalRole('FINANCE_MANAGER')).toBe('admin');
  });

  it('keeps finance and teacher review separated', () => {
    expect(canManageFinance('FINANCE_MANAGER')).toBe(true);
    expect(canManageFinance('TEACHER')).toBe(false);
    expect(canReviewTeachers('ACADEMIC_SUPERVISOR')).toBe(true);
    expect(canReviewTeachers('PARENT')).toBe(false);
  });
});
