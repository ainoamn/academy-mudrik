import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { canReviewTeachers } from '@/lib/permissions';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { staffCode } from '@/lib/ids';
import { writeAudit } from '@/lib/audit';
import { notifyUser } from '@/lib/notifications';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (!canReviewTeachers(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية اعتماد المعلمين.');
    const { id } = await params;
    const body = await request.json();
    const application = await prisma.teacherApplication.findUnique({ where: { id } });
    if (!application) throw new AppError(404, 'NOT_FOUND', 'الطلب غير موجود.');

    const status = body.status as string;
    const allowed = ['UNDER_REVIEW', 'DOCUMENTS_REQUIRED', 'ASSESSMENT_SCHEDULED', 'APPROVED', 'REJECTED', 'WITHDRAWN'];
    if (!allowed.includes(status)) throw new AppError(400, 'INVALID_STATUS', 'حالة الطلب غير صحيحة.');

    const updated = await prisma.teacherApplication.update({
      where: { id },
      data: {
        status: status as never,
        reviewNotes: body.reviewNotes,
        assessmentAt: body.assessmentAt ? new Date(body.assessmentAt) : application.assessmentAt,
        assessmentScore: body.assessmentScore,
        reviewerId: user.id,
        reviewedAt: new Date(),
      },
    });

    if (status === 'APPROVED') {
      if (!application.applicantAccountId) throw new AppError(400, 'NO_ACCOUNT', 'لا يوجد حساب مرتبط بالطلب.');
      await prisma.user.update({
        where: { id: application.applicantAccountId },
        data: { status: 'ACTIVE', role: 'TEACHER' },
      });
      const profile = await prisma.teacherProfile.upsert({
        where: { userId: application.applicantAccountId },
        update: {
          qualifications: application.qualifications,
          specializations: application.specializations,
          biography: application.biography,
          teachingPreference: application.teachingPreference,
          approvedAt: new Date(),
          applicationId: application.id,
          employmentStatus: 'ACTIVE',
        },
        create: {
          userId: application.applicantAccountId,
          staffCode: staffCode(),
          qualifications: application.qualifications,
          specializations: application.specializations,
          biography: application.biography,
          teachingPreference: application.teachingPreference,
          approvedAt: new Date(),
          applicationId: application.id,
        },
      });
      await prisma.teacherContract.create({
        data: {
          teacherUserId: application.applicantAccountId,
          teacherProfileId: profile.id,
          preference: application.teachingPreference,
          payModel: application.teachingPreference === 'VOLUNTEER' ? 'VOLUNTEER' : 'CUSTOM',
          notes: 'يُحدد الأجر لاحقاً بعد الاتفاق إن كان التعاون بمقابل.',
        },
      });
      await notifyUser({
        userId: application.applicantAccountId,
        title: 'تم اعتماد طلب التدريس',
        body: 'تم اعتماد حسابك ويمكنك الدخول إلى بوابة المعلم.',
      });
    }

    if (status === 'REJECTED' && application.applicantAccountId) {
      await notifyUser({
        userId: application.applicantAccountId,
        title: 'نتيجة طلب التدريس',
        body: body.reviewNotes || 'نعتذر، لم يتم اعتماد الطلب في هذه المرحلة.',
      });
    }

    await writeAudit({ userId: user.id, action: 'TEACHER_APPLICATION_REVIEW', entityType: 'TeacherApplication', entityId: id, metadata: { status } });
    return jsonOk({ application: updated });
  } catch (error) {
    return jsonError(error);
  }
}
