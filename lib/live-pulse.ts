import { prisma } from '@/lib/prisma';

let cachedRevision = 0;
let cachedAt = 0;

export async function readLiveRevision() {
  if (Date.now() - cachedAt < 400) return cachedRevision;
  try {
    const rows = await prisma.$queryRaw<Array<{ revision: number }>>`SELECT revision FROM "LivePulse" WHERE id = 1`;
    cachedRevision = rows[0]?.revision ?? 0;
    cachedAt = Date.now();
    return cachedRevision;
  } catch {
    return cachedRevision;
  }
}

export async function bumpLiveRevision() {
  try {
    await prisma.$executeRaw`
      INSERT INTO "LivePulse" ("id", "revision", "updatedAt")
      VALUES (1, 1, NOW())
      ON CONFLICT ("id") DO UPDATE
      SET "revision" = "LivePulse"."revision" + 1, "updatedAt" = NOW()
    `;
    cachedAt = 0;
  } catch {
    // Live pulse is optional until the table exists.
  }
}
