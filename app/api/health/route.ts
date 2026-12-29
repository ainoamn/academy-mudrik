import { prisma } from '@/lib/prisma';
import { jsonOk } from '@/lib/http';

export async function GET() {
  await prisma.$queryRaw`SELECT 1`;
  return jsonOk({ ok: true, service: 'academy-mudrik' });
}
