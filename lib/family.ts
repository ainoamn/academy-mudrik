import { prisma } from './prisma';
import { AppError } from './http';
import { SessionUser } from './auth';
import { assertParentOwnsStudent, getStudentForUser } from './access';

export async function resolveAccessibleStudent(user: SessionUser, studentId?: string | null) {
  if (user.role === 'STUDENT') {
    const student = await getStudentForUser(user);
    if (studentId && studentId !== student.id) {
      throw new AppError(403, 'FORBIDDEN', 'يمكنك متابعة ملفك فقط.');
    }
    return student;
  }
  if (!studentId) throw new AppError(400, 'STUDENT_REQUIRED', 'حدد ملف الطالب.');
  await assertParentOwnsStudent(user, studentId);
  const student = await prisma.studentProfile.findUnique({
    where: { id: studentId },
    include: { user: true, currentLevel: true },
  });
  if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'ملف الطالب غير موجود.');
  return student;
}

export async function uniqueLinkPin() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const exists = await prisma.studentProfile.findUnique({ where: { linkPin: pin } });
    if (!exists) return pin;
  }
  throw new AppError(500, 'PIN_GENERATION_FAILED', 'تعذر إنشاء رمز الربط.');
}
