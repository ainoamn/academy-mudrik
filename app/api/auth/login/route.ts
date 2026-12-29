import { prisma } from '@/lib/prisma';
import { createSession, normalizeIdentifier } from '@/lib/auth';
import { verifyPassword } from '@/lib/crypto';
import { jsonError, jsonOk, getClientIp, AppError } from '@/lib/http';
import { loginSchema, parseBody } from '@/lib/validation';
import { enforceRateLimit } from '@/lib/rate-limit';
import { writeAudit } from '@/lib/audit';
import { dashboardPath } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    await enforceRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
    const body = parseBody(loginSchema, await request.json());
    const id = normalizeIdentifier(body.identifier);
    const user = await prisma.user.findFirst({
      where: id.email ? { email: id.email } : { phone: id.phone },
    });
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'بيانات الدخول غير صحيحة.');
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_INACTIVE', 'الحساب غير مفعّل أو موقوف.');
    }
    await createSession(user.id, { ipAddress: ip, userAgent: request.headers.get('user-agent') ?? undefined });
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await writeAudit({ userId: user.id, action: 'LOGIN', entityType: 'User', entityId: user.id, ipAddress: ip });
    return jsonOk({
      user: { id: user.id, fullName: user.fullName, role: user.role },
      redirectTo: dashboardPath(user.role),
    });
  } catch (error) {
    return jsonError(error);
  }
}
