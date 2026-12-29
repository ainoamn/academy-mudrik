import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/crypto';
import { studentCode } from '@/lib/ids';
import { normalizePhone } from '@/lib/auth';
import { publicUserSelect } from '@/lib/safe-user';
import { uniqueLinkPin } from '@/lib/family';
import { parseBody, linkChildSchema } from '@/lib/validation';

export async function GET() {
  try {
    const user = await requireUser(['PARENT']);
    const parent = await prisma.parentProfile.findUnique({
      where: { userId: user.id },
      include: {
        children: {
          include: {
            student: {
              include: {
                user: { select: publicUserSelect },
                currentLevel: true,
                enrollments: { include: { group: { include: { schedules: true, videoRooms: true } } } },
              },
            },
          },
        },
      },
    });
    return jsonOk({ children: parent?.children ?? [] });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['PARENT']);
    const body = await request.json();
    const parent = await prisma.parentProfile.findUnique({ where: { userId: user.id } });
    if (!parent) throw new AppError(404, 'PARENT_NOT_FOUND', 'ملف ولي الأمر غير موجود.');

    if (body.mode === 'link') {
      const data = parseBody(linkChildSchema, body);
      const student = await prisma.studentProfile.findFirst({
        where: { studentCode: data.studentCode, linkPin: data.linkPin },
      });
      if (!student) throw new AppError(404, 'LINK_NOT_FOUND', 'رقم الطالب أو رمز الربط غير صحيح.');
      const existing = await prisma.parentStudent.findUnique({
        where: { parentId_studentId: { parentId: parent.id, studentId: student.id } },
      });
      if (existing) throw new AppError(409, 'ALREADY_LINKED', 'هذا الابن مرتبط بحسابك مسبقاً.');
      await prisma.parentStudent.create({
        data: {
          parentId: parent.id,
          studentId: student.id,
          relationship: data.relationship || 'ابن/ابنة',
          isPrimary: false,
          isVerified: true,
        },
      });
      return jsonOk({ studentId: student.id, linked: true }, 201);
    }

    if (!body.fullName || String(body.fullName).trim().length < 3) {
      throw new AppError(400, 'VALIDATION_ERROR', 'أدخل اسم الابن بشكل صحيح.');
    }
    const phone = normalizePhone(body.phone || `${user.phone}-S-${Date.now().toString().slice(-4)}`);
    const studentUser = await prisma.user.create({
      data: {
        fullName: body.fullName,
        phone,
        passwordHash: await hashPassword(body.password || `Az${Math.floor(100000 + Math.random() * 900000)}`),
        role: 'STUDENT',
        status: 'ACTIVE',
        studentProfile: { create: { studentCode: studentCode(), linkPin: await uniqueLinkPin(), dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined } },
      },
      include: { studentProfile: true },
    });
    await prisma.parentStudent.create({
      data: {
        parentId: parent.id,
        studentId: studentUser.studentProfile!.id,
        relationship: body.relationship || 'ابن/ابنة',
        isPrimary: true,
        isVerified: true,
      },
    });
    if (body.consent) {
      await prisma.consentRecord.create({
        data: {
          studentId: studentUser.studentProfile!.id,
          guardianUserId: user.id,
          type: 'CLASSROOM_PARTICIPATION',
          purpose: 'المشاركة في الحلقات المباشرة داخل المنصة',
          policyVersion: '2026-12',
          granted: true,
          grantedAt: new Date(),
        },
      });
    }
    return jsonOk({ studentId: studentUser.studentProfile!.id, linkPin: studentUser.studentProfile!.linkPin }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
