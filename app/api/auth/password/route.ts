import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { passwordSchema } from '@/lib/validation';
import { z } from 'zod';

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export async function POST(request: Request) {
  try {
    const session = await requireUser();
    const body = schema.parse(await request.json());
    const user = await prisma.user.findUniqueOrThrow({ where: { id: session.id } });
    if (!(await verifyPassword(body.currentPassword, user.passwordHash))) {
      throw new AppError(400, 'INVALID_PASSWORD', 'كلمة المرور الحالية غير صحيحة.');
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(body.newPassword) },
    });
    await prisma.authSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return jsonOk({ ok: true, message: 'تم تغيير كلمة المرور. سجّل الدخول مجدداً.' });
  } catch (error) {
    return jsonError(error);
  }
}
