import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { createAcademyRoomToken } from '@/lib/livekit-token';
import { teacherHasApprovedProfile } from '@/lib/access';

export async function POST(request: Request) {
  try {
    if (!process.env.LIVEKIT_URL || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
      return jsonOk({ error: 'LIVEKIT_NOT_CONFIGURED', message: 'خدمة الفصول المباشرة لم تُضبط بعد.' }, 503);
    }
    const user = await requireUser();
    const { roomCode } = await request.json();
    const room = await prisma.videoRoom.findUnique({
      where: { roomCode },
      include: { participants: true, group: { include: { enrollments: true } } },
    });
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'الفصل غير موجود.');
    if (room.status === 'ENDED' || room.status === 'CANCELLED') throw new AppError(400, 'ROOM_CLOSED', 'هذا الفصل مغلق.');

    const isHost = room.hostId === user.id;
    if (user.role === 'TEACHER') {
      const approved = await teacherHasApprovedProfile(user.id);
      if (!approved) throw new AppError(403, 'TEACHER_NOT_APPROVED', 'حساب المعلم غير معتمد للتدريس.');
    }

    let participant = room.participants.find((p) => p.userId === user.id);
    if (!isHost && !participant) {
      if (room.roomType === 'PUBLIC' && user.role === 'STUDENT') {
        const student = await prisma.studentProfile.findUnique({ where: { userId: user.id } });
        participant = await prisma.videoRoomParticipant.create({
          data: {
            roomId: room.id,
            userId: user.id,
            studentId: student?.id,
            status: room.waitingRoomEnabled ? 'WAITING' : 'APPROVED',
          },
        });
      } else {
        throw new AppError(403, 'NOT_A_MEMBER', 'لست ضمن المشاركين المصرح لهم في هذا الفصل.');
      }
    }

    if (!isHost && participant && ['WAITING', 'INVITED'].includes(participant.status) && room.waitingRoomEnabled) {
      throw new AppError(403, 'WAITING_APPROVAL', 'بانتظار موافقة المعلم للدخول إلى الفصل.');
    }
    if (participant?.status === 'REMOVED') throw new AppError(403, 'REMOVED', 'تم إخراجك من هذا الفصل.');

    if (room.parentApprovalRequired && user.role === 'STUDENT') {
      const student = await prisma.studentProfile.findUnique({
        where: { userId: user.id },
        include: { consents: true, parentLinks: true },
      });
      const consent = student?.consents.find((c) => c.type === 'CLASSROOM_PARTICIPATION' && c.granted && !c.withdrawnAt);
      if (student?.parentLinks.length && !consent) {
        throw new AppError(403, 'GUARDIAN_CONSENT_REQUIRED', 'يلزم توثيق موافقة ولي الأمر قبل دخول الفصل.');
      }
    }

    const joinedCount = room.participants.filter((p) => p.status === 'JOINED' || p.status === 'APPROVED').length;
    if (!isHost && joinedCount >= room.maxParticipants) throw new AppError(409, 'ROOM_FULL', 'اكتمل عدد المشاركين في الفصل.');

    if (participant) {
      await prisma.videoRoomParticipant.update({
        where: { id: participant.id },
        data: { status: 'JOINED', joinedAt: new Date() },
      });
    }

    const token = await createAcademyRoomToken({
      roomName: room.liveKitRoomName,
      identity: user.id,
      displayName: user.fullName,
      canPublish: isHost || user.role === 'TEACHER' || Boolean(participant?.canSpeak),
      canSubscribe: true,
      canPublishData: room.allowChat,
    });

    return jsonOk({ token, serverUrl: process.env.LIVEKIT_URL, room: { title: room.title, roomType: room.roomType } });
  } catch (error) {
    return jsonError(error);
  }
}
