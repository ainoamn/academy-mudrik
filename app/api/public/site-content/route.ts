import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk } from '@/lib/http';

export async function GET() {
  try {
    const contents = await prisma.siteContent.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { slug: 'asc' },
    });
    return jsonOk({ contents });
  } catch (error) {
    return jsonError(error);
  }
}
