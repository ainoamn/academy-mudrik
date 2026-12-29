import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, getClientIp, AppError } from '@/lib/http';
import { parseBody, teacherApplicationSchema } from '@/lib/validation';
import { sequentialCode } from '@/lib/ids';
import { enforceRateLimit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/auth';
import { canReviewTeachers } from '@/lib/permissions';
import { hashPassword } from '@/lib/crypto';
import { storePrivateFile } from '@/lib/storage';

export async function GET() {
  try {
    const user = await requireUser();
    if (!canReviewTeachers(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية مراجعة طلبات المعلمين.');
    const applications = await prisma.teacherApplication.findMany({ orderBy: { submittedAt: 'desc' }, take: 100 });
    return jsonOk({ applications });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`teacher-apply:${getClientIp(request)}`, 6, 60 * 60 * 1000);
    const contentType = request.headers.get('content-type') || '';
    let payload: Record<string, unknown> = {};
    let file: File | null = null;
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      payload = Object.fromEntries(form.entries());
      const maybeFile = form.get('cv');
      file = maybeFile instanceof File ? maybeFile : null;
    } else {
      payload = await request.json();
    }
    const body = parseBody(teacherApplicationSchema, payload);
    const existingUser = await prisma.user.findUnique({ where: { phone: body.phone } });
    const tempPassword = `Az${Math.floor(100000 + Math.random() * 900000)}`;
    const applicant = existingUser ?? await prisma.user.create({
      data: {
        fullName: body.fullName,
        phone: body.phone,
        email: body.email || undefined,
        passwordHash: await hashPassword(tempPassword),
        role: 'TEACHER',
        status: 'PENDING',
      },
    });
    const application = await prisma.teacherApplication.create({
      data: {
        applicationNumber: sequentialCode('TA'),
        fullName: body.fullName,
        phone: body.phone,
        email: body.email || undefined,
        governorate: body.governorate,
        qualifications: body.qualifications,
        specializations: [body.specialty],
        experienceYears: body.experienceYears,
        biography: body.biography,
        teachingPreference: body.teachingPreference,
        applicantAccountId: applicant.id,
      },
    });
    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const stored = await storePrivateFile({
        ownerUserId: applicant.id,
        applicationId: application.id,
        originalName: file.name,
        mimeType: file.type || 'application/octet-stream',
        buffer,
      });
      await prisma.teacherApplication.update({ where: { id: application.id }, data: { cvUrl: stored.id } });
    }
    return jsonOk({
      applicationNumber: application.applicationNumber,
      temporaryPassword: existingUser ? undefined : tempPassword,
      message: 'تم استلام الطلب. لن يتم تفعيل التدريس قبل الاعتماد.',
    }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
