import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk } from '@/lib/http';

export async function GET() {
  try {
    const teachers = await prisma.teacherProfile.findMany({
      where: { approvedAt: { not: null }, employmentStatus: 'ACTIVE', user: { status: 'ACTIVE' } },
      include: { user: { select: { fullName: true } } },
      orderBy: { approvedAt: 'desc' },
    });
    return jsonOk({
      teachers: teachers.map((row) => ({
        id: row.id,
        name: row.user.fullName,
        qualifications: row.qualifications,
        specializations: row.specializations,
        biography: row.biography,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}
