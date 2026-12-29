import { prisma } from '@/lib/prisma';
import { hashPassword, sha256 } from '@/lib/crypto';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { passwordSchema } from '@/lib/validation';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();
    passwordSchema.parse(password);
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(String(token || '')) } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new AppError(400, 'INVALID_TOKEN', 'رمز الاستعادة غير صالح أو منتهٍ.');
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(password) } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.authSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
