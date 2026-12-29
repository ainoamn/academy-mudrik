import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/crypto';
import { studentCode } from '@/lib/ids';
import { normalizePhone } from '@/lib/auth';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser(['PARENT']);
    const parent = await prisma.parentProfile.findUnique({
      where: { userId: user.id },
      include: { children: { include: { student: { include: { user: { select: publicUserSelect }, currentLevel: true, enrollments: { include: { group: true } } } } } } },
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
    const phone = normalizePhone(body.phone || `${user.phone}-S-${Date.now().toString().slice(-4)}`);
    const studentUser = await prisma.user.create({
      data: {
        fullName: body.fullName,
        phone,
        passwordHash: await hashPassword(body.password || `Az${Math.floor(100000 + Math.random() * 900000)}`),
        role: 'STUDENT',
        status: 'ACTIVE',
        studentProfile: { create: { studentCode: studentCode(), dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined } },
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
    return jsonOk({ studentId: studentUser.studentProfile!.id }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
