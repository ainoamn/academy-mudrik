import { AccountStatus, UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { hashPassword, randomToken } from '@/lib/crypto';
import { normalizePhone } from '@/lib/auth';
import type { IdentityProfile } from './identity';

function bootstrapAdminEmails() {
  return (process.env.ACADEMY_ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

function isBootstrapAdmin(email: string) {
  return bootstrapAdminEmails().includes(email);
}

function placeholderPhone(sub: string) {
  return `bhd-${sub.replace(/[^a-zA-Z0-9]/g, '').slice(0, 40)}`;
}

async function uniquePhone(preferred: string | null | undefined, sub: string, currentUserId?: string) {
  const candidates = [preferred ? normalizePhone(preferred) : '', placeholderPhone(sub)].filter(Boolean);
  for (const phone of candidates) {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (!existing || existing.id === currentUserId) return phone;
  }
  return `${placeholderPhone(sub)}-${randomToken(4)}`;
}

export async function upsertUserFromIdentity(profile: IdentityProfile) {
  const email = profile.email.trim().toLowerCase();
  const now = new Date();

  const bySub = await prisma.user.findUnique({ where: { bhdSub: profile.sub } });
  if (bySub) {
    return prisma.user.update({
      where: { id: bySub.id },
      data: {
        fullName: profile.name || bySub.fullName,
        email,
        emailVerifiedAt: bySub.emailVerifiedAt ?? now,
        lastLoginAt: now,
        status: bySub.status === AccountStatus.PENDING ? AccountStatus.ACTIVE : bySub.status,
        ...(isBootstrapAdmin(email) ? { role: UserRole.SUPER_ADMIN } : {}),
      },
    });
  }

  const byEmail = await prisma.user.findUnique({ where: { email } });
  if (byEmail && !byEmail.bhdSub) {
    return prisma.user.update({
      where: { id: byEmail.id },
      data: {
        bhdSub: profile.sub,
        fullName: profile.name || byEmail.fullName,
        emailVerifiedAt: byEmail.emailVerifiedAt ?? now,
        lastLoginAt: now,
        status: byEmail.status === AccountStatus.PENDING ? AccountStatus.ACTIVE : byEmail.status,
        ...(isBootstrapAdmin(email) ? { role: UserRole.SUPER_ADMIN } : {}),
      },
    });
  }

  const phone = await uniquePhone(profile.phone, profile.sub);
  return prisma.user.create({
    data: {
      fullName: profile.name || email,
      email,
      phone,
      bhdSub: profile.sub,
      passwordHash: await hashPassword(randomToken(24)),
      role: isBootstrapAdmin(email) ? UserRole.SUPER_ADMIN : UserRole.PARENT,
      status: AccountStatus.ACTIVE,
      emailVerifiedAt: now,
      lastLoginAt: now,
      ...(isBootstrapAdmin(email) ? {} : { parentProfile: { create: {} } }),
    },
  });
}
