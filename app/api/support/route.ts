import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { parseBody, supportSchema } from '@/lib/validation';
import { isStaff } from '@/lib/permissions';
import { publicUserSelect } from '@/lib/safe-user';

export async function GET() {
  try {
    const user = await requireUser();
    const tickets = await prisma.supportTicket.findMany({
      where: isStaff(user.role) || user.role === 'TEACHER' || user.role === 'ACADEMIC_SUPERVISOR' ? {} : { createdById: user.id },
      include: { createdBy: { select: publicUserSelect }, student: { include: { user: { select: publicUserSelect } } } },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
    return jsonOk({ tickets });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = parseBody(supportSchema, await request.json());
    const ticket = await prisma.supportTicket.create({
      data: {
        createdById: user.id,
        studentId: body.studentId,
        category: body.category,
        subject: body.subject,
        body: body.body,
      },
    });
    return jsonOk({ ticket }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
