import { prisma } from '@/lib/prisma';
import { requireUser, normalizePhone } from '@/lib/auth';
import { sha256 } from '@/lib/crypto';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { notifyUser } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { action, code } = await request.json();
    if (action === 'request') {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      await prisma.otpChallenge.create({
        data: {
          userId: user.id,
          phone: normalizePhone(user.phone),
          purpose: 'PHONE_VERIFY',
          codeHash: sha256(otp),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });
      await notifyUser({
        userId: user.id,
        title: 'رمز التحقق',
        body: `رمز التحقق الخاص بك: ${otp}`,
      });
      return jsonOk({ ok: true, message: 'تم إنشاء رمز التحقق وإرساله داخل المنصة إلى حين تفعيل مزود الرسائل.' });
    }
    const challenge = await prisma.otpChallenge.findFirst({
      where: { userId: user.id, purpose: 'PHONE_VERIFY', consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!challenge || challenge.expiresAt < new Date() || challenge.attempts >= 5) {
      throw new AppError(400, 'OTP_INVALID', 'رمز التحقق غير صالح.');
    }
    if (challenge.codeHash !== sha256(String(code || ''))) {
      await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
      throw new AppError(400, 'OTP_INVALID', 'رمز التحقق غير صحيح.');
    }
    await prisma.$transaction([
      prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } }),
      prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: new Date() } }),
    ]);
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
