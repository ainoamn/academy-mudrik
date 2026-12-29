import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk } from '@/lib/http';

export async function GET() {
  try {
    const [levels, courses, programs] = await Promise.all([
      prisma.learningLevel.findMany({ where: { status: 'ACTIVE' }, orderBy: { sequence: 'asc' } }),
      prisma.course.findMany({ where: { status: { in: ['OPEN', 'FULL'] } }, include: { level: true }, orderBy: { title: 'asc' } }),
      prisma.program.findMany({ where: { status: 'ACTIVE' }, orderBy: { displayOrder: 'asc' } }),
    ]);
    return jsonOk({
      levels: levels.map((level) => ({
        id: level.id,
        code: level.code,
        name: level.name,
        description: level.description,
        sequence: level.sequence,
        requiresAssessment: level.requiresAssessment,
      })),
      courses: courses.map((course) => ({
        id: course.id,
        code: course.code,
        title: course.title,
        description: course.description,
        feeType: course.feeType,
        price: course.price.toString(),
        currency: course.currency,
        minAge: course.minAge,
        maxAge: course.maxAge,
        capacity: course.capacity,
        status: course.status,
        levelName: course.level?.name ?? null,
        isChildFriendly: course.isChildFriendly,
      })),
      programs,
    });
  } catch (error) {
    return jsonError(error);
  }
}
