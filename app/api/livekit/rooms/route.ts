import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { sequentialCode } from '@/lib/ids';
import { teacherHasApprovedProfile } from '@/lib/access';

export async function GET() {
  try {
    const user = await requireUser();
    const rooms = await prisma.videoRoom.findMany({
      where: user.role === 'TEACHER' ? { hostId: user.id } : user.role === 'STUDENT' ? { OR: [{ roomType: 'PUBLIC' }, { participants: { some: { userId: user.id } } }] } : {},
      include: { host: true, group: true, participants: true },
      orderBy: { createdAt: 'desc' },
    });
    return jsonOk({ rooms });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(['TEACHER', 'ADMIN', 'SUPER_ADMIN', 'ACADEMIC_SUPERVISOR']);
    if (user.role === 'TEACHER' && !(await teacherHasApprovedProfile(user.id))) {
      throw new AppError(403, 'TEACHER_NOT_APPROVED', 'لا يمكن إنشاء فصل قبل اعتماد المعلم.');
    }
    const body = await request.json();
    const roomCode = sequentialCode('RM').toLowerCase();
    const room = await prisma.videoRoom.create({
      data: {
        roomCode,
        title: body.title || 'حلقة مباشرة',
        roomType: body.roomType || 'GROUP',
        hostId: user.id,
        groupId: body.groupId,
        liveKitRoomName: `az-${roomCode}`,
        maxParticipants: body.maxParticipants || (body.roomType === 'PRIVATE' ? 3 : 12),
        status: 'OPEN',
        waitingRoomEnabled: body.waitingRoomEnabled ?? true,
        allowChat: body.allowChat ?? true,
        allowScreenShare: Boolean(body.allowScreenShare),
      },
    });
    if (body.groupId) {
      const enrollments = await prisma.enrollment.findMany({
        where: { groupId: body.groupId, status: 'ACTIVE' },
        include: { student: true },
      });
      for (const enrollment of enrollments) {
        await prisma.videoRoomParticipant.create({
          data: {
            roomId: room.id,
            userId: enrollment.student.userId,
            studentId: enrollment.studentId,
            status: 'INVITED',
          },
        });
      }
    }
    return jsonOk({ room }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
