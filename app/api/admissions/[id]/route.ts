import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canReviewAdmissions } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { writeAudit } from '@/lib/audit';
import { hashPassword } from '@/lib/crypto';
import { studentCode } from '@/lib/ids';
import { uniqueLinkPin } from '@/lib/family';
import { notifyUser } from '@/lib/notifications';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!canReviewAdmissions(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية مراجعة الطلبات.');
    const { id } = await params;
    const { status, reviewNotes } = await request.json();
    if (!['UNDER_REVIEW', 'NEEDS_ASSESSMENT', 'ACCEPTED', 'REJECTED', 'CANCELLED'].includes(status)) {
      throw new AppError(400, 'INVALID_STATUS', 'حالة الطلب غير صحيحة.');
    }
    const existing = await prisma.enrollmentRequest.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'الطلب غير موجود.');

    const updated = await prisma.enrollmentRequest.update({
      where: { id },
      data: { status, reviewNotes, reviewedById: user.id, reviewedAt: new Date() },
    });

    if (status === 'ACCEPTED') {
      const tempPassword = `Az${Math.floor(100000 + Math.random() * 900000)}`;
      const parentPhone = existing.guardianPhone;
      let parent = await prisma.user.findUnique({ where: { phone: parentPhone } });
      if (!parent) {
        parent = await prisma.user.create({
          data: {
            fullName: existing.guardianName || `ولي أمر ${existing.studentName}`,
            phone: parentPhone,
            email: existing.guardianEmail,
            passwordHash: await hashPassword(tempPassword),
            role: 'PARENT',
            status: 'ACTIVE',
            parentProfile: { create: {} },
          },
        });
      }
      const studentPhone = `${parentPhone}-S-${existing.requestNumber.slice(-4)}`;
      const studentUser = await prisma.user.create({
        data: {
          fullName: existing.studentName,
          phone: studentPhone,
          passwordHash: await hashPassword(tempPassword),
          role: 'STUDENT',
          status: 'ACTIVE',
          studentProfile: {
            create: {
              studentCode: studentCode(),
              linkPin: await uniqueLinkPin(),
              requestedLevelId: existing.desiredLevelId,
            },
          },
        },
        include: { studentProfile: true },
      });
      const parentProfile = await prisma.parentProfile.findUnique({ where: { userId: parent.id } });
      if (parentProfile && studentUser.studentProfile) {
        await prisma.parentStudent.upsert({
          where: { parentId_studentId: { parentId: parentProfile.id, studentId: studentUser.studentProfile.id } },
          update: { isVerified: true, isPrimary: true },
          create: { parentId: parentProfile.id, studentId: studentUser.studentProfile.id, isVerified: true, isPrimary: true, relationship: 'ولي أمر' },
        });
        if (existing.desiredLevelId) {
          await prisma.levelPlacement.create({
            data: {
              studentId: studentUser.studentProfile.id,
              requestedLevelId: existing.desiredLevelId,
              status: 'REQUESTED',
            },
          });
        }
      }
      await notifyUser({
        userId: parent.id,
        title: 'تم قبول طلب الالتحاق',
        body: `تم قبول طلب ${existing.studentName}. كلمة المرور المؤقتة: ${tempPassword}`,
      });
    }

    await writeAudit({ userId: user.id, action: 'ADMISSION_REVIEW', entityType: 'EnrollmentRequest', entityId: id, metadata: { status } });
    return jsonOk({ request: updated });
  } catch (error) {
    return jsonError(error);
  }
}
