import { prisma } from './prisma';
import { AppError } from './http';
import { SessionUser } from './auth';
import { canManageAcademics, canManageFinance, isStaff } from './permissions';
import { publicUserSelect } from './safe-user';

export async function getStudentForUser(user: SessionUser) {
  if (user.role !== 'STUDENT') throw new AppError(403, 'FORBIDDEN', 'هذه العملية خاصة بالطالب.');
  const student = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    include: { user: { select: { ...publicUserSelect, phone: true, email: true } }, currentLevel: true, requestedLevel: true },
  });
  if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'ملف الطالب غير موجود.');
  return student;
}

export async function getParentChildren(user: SessionUser) {
  if (user.role !== 'PARENT' && !isStaff(user.role)) {
    throw new AppError(403, 'FORBIDDEN', 'هذه العملية خاصة بولي الأمر.');
  }
  const parent = await prisma.parentProfile.findUnique({
    where: { userId: user.id },
    include: {
      children: {
        where: { isVerified: true },
        include: {
          student: {
            include: {
              user: { select: publicUserSelect },
              currentLevel: true,
              enrollments: { include: { group: { include: { teacher: { select: publicUserSelect }, schedules: true, videoRooms: true } } } },
            },
          },
        },
      },
    },
  });
  if (!parent && user.role === 'PARENT') throw new AppError(404, 'PARENT_NOT_FOUND', 'ملف ولي الأمر غير موجود.');
  return parent;
}

export async function assertParentOwnsStudent(user: SessionUser, studentId: string) {
  if (isStaff(user.role) || canManageAcademics(user.role) || canManageFinance(user.role)) return;
  if (user.role === 'STUDENT') {
    const student = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
    if (student?.id === studentId) return;
  }
  if (user.role === 'PARENT') {
    const link = await prisma.parentStudent.findFirst({
      where: { studentId, isVerified: true, parent: { userId: user.id } },
    });
    if (link) return;
  }
  if (user.role === 'TEACHER') {
    const enrollment = await prisma.enrollment.findFirst({
      where: { studentId, status: 'ACTIVE', group: { teacherId: user.id } },
    });
    if (enrollment) return;
  }
  throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية الاطلاع على بيانات هذا الطالب.');
}

export async function assertTeacherOwnsGroup(user: SessionUser, groupId: string) {
  if (canManageAcademics(user.role) || user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return;
  if (user.role !== 'TEACHER') throw new AppError(403, 'FORBIDDEN', 'هذه العملية خاصة بالمعلم.');
  const group = await prisma.learningGroup.findFirst({ where: { id: groupId, teacherId: user.id } });
  if (!group) throw new AppError(403, 'FORBIDDEN', 'لا يمكنك إدارة مجموعة غير مسندة إليك.');
}

export async function teacherHasApprovedProfile(userId: string) {
  const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
  return Boolean(profile?.approvedAt);
}
