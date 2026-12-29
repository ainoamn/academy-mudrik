import { z } from 'zod';
import { AppError } from '../http';

export const phoneSchema = z.string().trim().min(8).max(20);
export const passwordSchema = z.string().min(8).max(72);

export const loginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  phone: phoneSchema,
  email: z.string().email().optional().or(z.literal('')),
  password: passwordSchema,
  role: z.enum(['PARENT', 'STUDENT']),
});

export const admissionSchema = z.object({
  studentName: z.string().trim().min(3),
  guardianName: z.string().trim().optional(),
  guardianPhone: phoneSchema,
  guardianEmail: z.string().email().optional().or(z.literal('')),
  ageBand: z.string().optional(),
  programName: z.string().optional(),
  desiredLevel: z.string().optional(),
  courseTitle: z.string().optional(),
  notes: z.string().max(2000).optional(),
  recitationFileId: z.string().optional(),
  termsAccepted: z.boolean().optional(),
});

export const wirdSchema = z.object({
  studentId: z.string().optional(),
  newPortion: z.string().trim().max(200).optional(),
  revisionPortion: z.string().trim().max(200).optional(),
  recitationPortion: z.string().trim().max(200).optional(),
  companionStudentId: z.string().optional(),
  companionAbsentExcused: z.boolean().optional(),
  notes: z.string().max(500).optional(),
});

export const excuseSchema = z.object({
  studentId: z.string().optional(),
  groupId: z.string().optional(),
  sessionId: z.string().optional(),
  excuseDate: z.string().min(8),
  reason: z.string().trim().min(5).max(1000),
});

export const supportSchema = z.object({
  studentId: z.string().optional(),
  category: z.enum(['GENERAL', 'ATTENDANCE_OBJECTION', 'GRADE_OBJECTION', 'TECHNICAL', 'COMPLAINT']).default('GENERAL'),
  subject: z.string().trim().min(3).max(160),
  body: z.string().trim().min(8).max(4000),
});

export const linkChildSchema = z.object({
  studentCode: z.string().trim().min(3),
  linkPin: z.string().trim().regex(/^\d{6}$/),
  relationship: z.string().optional(),
});

export const teacherApplicationSchema = z.object({
  fullName: z.string().trim().min(3),
  phone: phoneSchema,
  email: z.string().email().optional().or(z.literal('')),
  governorate: z.string().optional(),
  qualifications: z.string().trim().min(2),
  specialty: z.string().trim().min(2),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  biography: z.string().max(4000).optional(),
  teachingPreference: z.enum(['VOLUNTEER', 'PAID', 'OPEN_TO_DISCUSSION']),
});

export const placementRequestSchema = z.object({
  requestedLevelId: z.string().min(1),
});

export const placementAssessSchema = z.object({
  placementId: z.string().min(1),
  score: z.coerce.number().min(0).max(100).optional(),
  recommendedLevelId: z.string().min(1),
  recommendationReason: z.string().max(2000).optional(),
  assessorNotes: z.string().max(2000).optional(),
});

export const attendanceSchema = z.object({
  sessionId: z.string().min(1),
  studentId: z.string().min(1),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  note: z.string().max(500).optional(),
});

export const memorizationSchema = z.object({
  studentId: z.string().min(1),
  sessionId: z.string().optional(),
  recordType: z.enum(['NEW_MEMORIZATION', 'REVISION', 'RECITATION']),
  surahNumber: z.coerce.number().int().min(1).max(114),
  startVerse: z.coerce.number().int().min(1),
  endVerse: z.coerce.number().int().min(1),
  qualityScore: z.coerce.number().min(0).max(100).optional(),
  tajweedScore: z.coerce.number().min(0).max(100).optional(),
  fluencyScore: z.coerce.number().min(0).max(100).optional(),
  mistakesCount: z.coerce.number().int().min(0).optional(),
  teacherNotes: z.string().max(2000).optional(),
});

export function parseBody<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues[0]?.message || 'البيانات المدخلة غير صحيحة.';
    throw new AppError(400, 'VALIDATION_ERROR', message);
  }
  return result.data;
}
