import { prisma } from './prisma';
import { AppError } from './http';

export async function enforceRateLimit(key: string, limit: number, windowMs: number) {
  const now = new Date();
  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });
  if (!existing || existing.resetAt <= now) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      update: { count: 1, resetAt: new Date(now.getTime() + windowMs) },
      create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
    });
    return;
  }
  if (existing.count >= limit) {
    throw new AppError(429, 'RATE_LIMITED', 'تم تجاوز عدد المحاولات المسموح. حاول لاحقاً.');
  }
  await prisma.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });
}
