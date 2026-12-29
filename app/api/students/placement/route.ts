import { requireUser } from '@/lib/auth';
import { getStudentForUser, assertParentOwnsStudent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { parseBody, placementRequestSchema, placementAssessSchema } from '@/lib/validation';
import { canManageAcademics } from '@/lib/permissions';
import { notifyUser } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    if (body.action === 'assess') {
      if (!canManageAcademics(user.role) && user.role !== 'TEACHER') throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية التقييم.');
      const data = parseBody(placementAssessSchema, body);
      const placement = await prisma.levelPlacement.findUnique({ where: { id: data.placementId }, include: { student: { include: { parentLinks: { include: { parent: true } } } } } });
      if (!placement) throw new AppError(404, 'NOT_FOUND', 'طلب المستوى غير موجود.');
      const differs = data.recommendedLevelId !== placement.requestedLevelId;
      const updated = await prisma.levelPlacement.update({
        where: { id: placement.id },
        data: {
          assessedById: user.id,
          score: data.score,
          recommendedLevelId: data.recommendedLevelId,
          recommendationReason: data.recommendationReason,
          assessorNotes: data.assessorNotes,
          assessedAt: new Date(),
          status: differs ? 'AWAITING_CONFIRMATION' : 'APPROVED',
          approvedLevelId: differs ? undefined : data.recommendedLevelId,
          approvedAt: differs ? undefined : new Date(),
        },
      });
      if (!differs) {
        await prisma.studentProfile.update({ where: { id: placement.studentId }, data: { currentLevelId: data.recommendedLevelId } });
      } else {
        for (const link of placement.student.parentLinks) {
          await notifyUser({
            userId: link.parent.userId,
            title: 'توصية بتغيير المستوى',
            body: data.recommendationReason || 'أوصى المختص بمستوى مختلف عن الاختيار الأول. يلزم تأكيد ولي الأمر.',
          });
        }
      }
      return jsonOk({ placement: updated });
    }

    if (body.action === 'confirm') {
      const placement = await prisma.levelPlacement.findUnique({ where: { id: body.placementId } });
      if (!placement) throw new AppError(404, 'NOT_FOUND', 'طلب المستوى غير موجود.');
      await assertParentOwnsStudent(user, placement.studentId);
      if (placement.status !== 'AWAITING_CONFIRMATION' || !placement.recommendedLevelId) {
        throw new AppError(400, 'INVALID_STATE', 'لا توجد توصية بانتظار التأكيد.');
      }
      const accepted = Boolean(body.accepted);
      const updated = await prisma.levelPlacement.update({
        where: { id: placement.id },
        data: {
          status: accepted ? 'APPROVED' : 'DECLINED',
          guardianConfirmedAt: new Date(),
          approvedLevelId: accepted ? placement.recommendedLevelId : placement.requestedLevelId,
          approvedAt: accepted ? new Date() : undefined,
        },
      });
      if (accepted) {
        await prisma.studentProfile.update({ where: { id: placement.studentId }, data: { currentLevelId: placement.recommendedLevelId } });
      }
      return jsonOk({ placement: updated });
    }

    const student = user.role === 'STUDENT'
      ? await getStudentForUser(user)
      : await prisma.studentProfile.findUnique({ where: { id: body.studentId } });
    if (!student) throw new AppError(404, 'STUDENT_NOT_FOUND', 'الطالب غير موجود.');
    await assertParentOwnsStudent(user, student.id);
    const data = parseBody(placementRequestSchema, body);
    const level = await prisma.learningLevel.findUnique({ where: { id: data.requestedLevelId } });
    if (!level || level.status !== 'ACTIVE') throw new AppError(400, 'LEVEL_UNAVAILABLE', 'المستوى غير متاح.');
    const placement = await prisma.levelPlacement.create({
      data: { studentId: student.id, requestedLevelId: level.id, status: 'REQUESTED' },
    });
    await prisma.studentProfile.update({ where: { id: student.id }, data: { requestedLevelId: level.id } });
    return jsonOk({ placement }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
