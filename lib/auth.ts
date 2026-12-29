import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AccountStatus, User, UserRole } from '@prisma/client';
import { prisma } from './prisma';
import { randomToken, sha256 } from './crypto';
import { AppError } from './http';

export const SESSION_COOKIE = 'az_session';
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 40;

export type SessionUser = Pick<User, 'id' | 'fullName' | 'email' | 'phone' | 'role' | 'status' | 'preferredLanguage' | 'bhdSub'>;

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  };
}

export function attachSessionCookie(response: NextResponse, token: string) {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
}

export async function createSessionRecord(userId: string, meta?: { ipAddress?: string; userAgent?: string }) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  await prisma.authSession.create({
    data: {
      userId,
      tokenHash: sha256(token),
      expiresAt,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    },
  });
  return token;
}

export async function createSession(userId: string, meta?: { ipAddress?: string; userAgent?: string }) {
  const token = await createSessionRecord(userId, meta);
  const store = await cookies();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  store.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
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
    bhdSub: session.user.bhdSub,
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
