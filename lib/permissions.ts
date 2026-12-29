import { UserRole } from '@prisma/client';

export const STAFF_ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'ACADEMIC_SUPERVISOR',
  'ADMISSIONS_OFFICER',
  'FINANCE_MANAGER',
  'SUPPORT',
];

export const ADMIN_ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN'];

export function isStaff(role: UserRole) {
  return STAFF_ROLES.includes(role);
}

export function canManageUsers(role: UserRole) {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canReviewAdmissions(role: UserRole) {
  return ['SUPER_ADMIN', 'ADMIN', 'ADMISSIONS_OFFICER', 'ACADEMIC_SUPERVISOR'].includes(role);
}

export function canReviewTeachers(role: UserRole) {
  return ['SUPER_ADMIN', 'ADMIN', 'ACADEMIC_SUPERVISOR'].includes(role);
}

export function canManageAcademics(role: UserRole) {
  return ['SUPER_ADMIN', 'ADMIN', 'ACADEMIC_SUPERVISOR'].includes(role);
}

export function canManageFinance(role: UserRole) {
  return ['SUPER_ADMIN', 'ADMIN', 'FINANCE_MANAGER'].includes(role);
}

export function canManageEngagement(role: UserRole) {
  return ['SUPER_ADMIN', 'ADMIN', 'ACADEMIC_SUPERVISOR', 'TEACHER'].includes(role);
}

export function dashboardPath(role: UserRole) {
  if (role === 'PARENT') return '/parent';
  if (role === 'STUDENT') return '/student';
  if (role === 'TEACHER') return '/teacher';
  return '/admin';
}

export function portalRole(role: UserRole): 'parent' | 'student' | 'teacher' | 'admin' {
  if (role === 'PARENT') return 'parent';
  if (role === 'STUDENT') return 'student';
  if (role === 'TEACHER') return 'teacher';
  return 'admin';
}
