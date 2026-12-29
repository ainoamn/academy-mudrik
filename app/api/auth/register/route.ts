import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/crypto';
import { createSession, normalizePhone } from '@/lib/auth';
import { jsonError, jsonOk, getClientIp, AppError } from '@/lib/http';
import { parseBody, registerSchema } from '@/lib/validation';
import { enforceRateLimit } from '@/lib/rate-limit';
import { studentCode } from '@/lib/ids';
import { dashboardPath } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`register:${getClientIp(request)}`, 8, 60 * 60 * 1000);
    const body = parseBody(registerSchema, await request.json());
    const phone = normalizePhone(body.phone);
    const exists = await prisma.user.findFirst({
      where: { OR: [{ phone }, ...(body.email ? [{ email: body.email.toLowerCase() }] : [])] },
    });
    if (exists) throw new AppError(409, 'ACCOUNT_EXISTS', 'يوجد حساب مرتبط بهذا الهاتف أو البريد.');

    const user = await prisma.user.create({
      data: {
        fullName: body.fullName,
        phone,
        email: body.email ? body.email.toLowerCase() : undefined,
        passwordHash: await hashPassword(body.password),
        role: body.role,
        status: 'ACTIVE',
        parentProfile: body.role === 'PARENT' ? { create: {} } : undefined,
        studentProfile: body.role === 'STUDENT' ? { create: { studentCode: studentCode(), linkPin: String(Math.floor(100000 + Math.random() * 900000)) } } : undefined,
      },
    });
    await createSession(user.id);
    return jsonOk({ user: { id: user.id, role: user.role }, redirectTo: dashboardPath(user.role) }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
