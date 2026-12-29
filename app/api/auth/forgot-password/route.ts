import { prisma } from '@/lib/prisma';
import { normalizeIdentifier } from '@/lib/auth';
import { randomToken, sha256 } from '@/lib/crypto';
import { jsonError, jsonOk, getClientIp } from '@/lib/http';
import { enforceRateLimit } from '@/lib/rate-limit';
import { notifyUser } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`forgot:${getClientIp(request)}`, 5, 60 * 60 * 1000);
    const { identifier } = await request.json();
    const id = normalizeIdentifier(String(identifier || ''));
    const user = await prisma.user.findFirst({
      where: id.email ? { email: id.email } : { phone: id.phone },
    });
    if (user) {
      const token = randomToken();
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      await notifyUser({
        userId: user.id,
        title: 'استعادة كلمة المرور',
        body: `رمز الاستعادة صالح لمدة ساعة. استخدم صفحة الاستعادة وأدخل الرمز: ${token.slice(0, 8)}`,
      });
    }
    return jsonOk({ ok: true, message: 'إذا كان الحساب موجوداً فستصلك تعليمات الاستعادة.' });
  } catch (error) {
    return jsonError(error);
  }
}
