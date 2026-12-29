import { cookies } from 'next/headers';
import { AccountStatus, User, UserRole } from '@prisma/client';
import { prisma } from './prisma';
import { randomToken, sha256 } from './crypto';
import { AppError } from './http';

export const SESSION_COOKIE = 'az_session';
const SESSION_DAYS = 7;

export type SessionUser = Pick<User, 'id' | 'fullName' | 'email' | 'phone' | 'role' | 'status' | 'preferredLanguage'>;

export async function createSession(userId: string, meta?: { ipAddress?: string; userAgent?: string }) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.authSession.create({
    data: {
      userId,
      tokenHash: sha256(token),
      expiresAt,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
  return token;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.authSession.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', expires: new Date(0) });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.authSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (session.user.status !== 'ACTIVE') return null;
  return {
    id: session.user.id,
    fullName: session.user.fullName,
    email: session.user.email,
    phone: session.user.phone,
    role: session.user.role,
    status: session.user.status,
    preferredLanguage: session.user.preferredLanguage,
  };
}

export async function requireUser(roles?: UserRole[]) {
  const user = await getSessionUser();
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'يلزم تسجيل الدخول.');
  if (roles && !roles.includes(user.role) && user.role !== 'SUPER_ADMIN') {
    throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية تنفيذ هذا الإجراء.');
  }
  return user;
}

export async function requireActiveAccount(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status !== AccountStatus.ACTIVE) {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'الحساب غير مفعّل.');
  }
  return user;
}

export function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, '').replace(/^00/, '+');
}

export function normalizeIdentifier(value: string) {
  const trimmed = value.trim();
  if (trimmed.includes('@')) return { email: trimmed.toLowerCase(), phone: undefined };
  return { email: undefined, phone: normalizePhone(trimmed) };
}
