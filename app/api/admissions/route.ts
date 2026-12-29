import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, getClientIp } from '@/lib/http';
import { admissionSchema, parseBody } from '@/lib/validation';
import { sequentialCode } from '@/lib/ids';
import { enforceRateLimit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/auth';
import { canReviewAdmissions } from '@/lib/permissions';
import { AppError } from '@/lib/http';
import { writeAudit } from '@/lib/audit';

export async function GET() {
  try {
    const user = await requireUser();
    if (!canReviewAdmissions(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية مراجعة طلبات الالتحاق.');
    const requests = await prisma.enrollmentRequest.findMany({
      include: { program: true, desiredLevel: true, requestedCourse: true },
      orderBy: { submittedAt: 'desc' },
      take: 100,
    });
    return jsonOk({ requests });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`admissions:${getClientIp(request)}`, 8, 60 * 60 * 1000);
    const body = parseBody(admissionSchema, await request.json());
    if (!body.termsAccepted) throw new AppError(400, 'TERMS_REQUIRED', 'يجب الموافقة على شروط القبول قبل إرسال الطلب.');
    const [program, level, course] = await Promise.all([
      body.programName ? prisma.program.findFirst({ where: { name: body.programName } }) : null,
      body.desiredLevel ? prisma.learningLevel.findFirst({ where: { OR: [{ name: body.desiredLevel }, { id: body.desiredLevel }] } }) : null,
      body.courseTitle ? prisma.course.findFirst({ where: { OR: [{ title: body.courseTitle }, { id: body.courseTitle }] } }) : null,
    ]);
    const created = await prisma.enrollmentRequest.create({
      data: {
        requestNumber: sequentialCode('AZ'),
        studentName: body.studentName,
        guardianName: body.guardianName,
        guardianPhone: body.guardianPhone,
        guardianEmail: body.guardianEmail || undefined,
        ageBand: body.ageBand,
        programId: program?.id,
        desiredLevelId: level?.id,
        requestedCourseId: course?.id,
        notes: body.notes,
        recitationFileId: body.recitationFileId,
        termsAccepted: true,
        termsVersion: '2026-12',
      },
    });
    await writeAudit({ action: 'ADMISSION_SUBMITTED', entityType: 'EnrollmentRequest', entityId: created.id, ipAddress: getClientIp(request) });
    return jsonOk({ requestNumber: created.requestNumber, id: created.id }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
