import { WebhookReceiver } from 'livekit-server-sdk';
import { prisma } from '@/lib/prisma';
import { jsonError, jsonOk, AppError } from '@/lib/http';

export async function POST(request: Request) {
  try {
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    if (!apiKey || !apiSecret) throw new AppError(503, 'LIVEKIT_NOT_CONFIGURED', 'LiveKit غير مضبوط.');
    const receiver = new WebhookReceiver(apiKey, apiSecret);
    const body = await request.text();
    const event = await receiver.receive(body, request.headers.get('authorization') || undefined);
    const roomName = event.room?.name;
    if (!roomName) return jsonOk({ ok: true });
    const room = await prisma.videoRoom.findUnique({ where: { liveKitRoomName: roomName } });
    if (!room) return jsonOk({ ok: true });

    if (event.event === 'room_started') {
      await prisma.videoRoom.update({ where: { id: room.id }, data: { status: 'LIVE' } });
    }
    if (event.event === 'room_finished') {
      await prisma.videoRoom.update({ where: { id: room.id }, data: { status: 'ENDED', endedAt: new Date() } });
    }
    if (event.event === 'participant_joined' && event.participant?.identity) {
      await prisma.videoRoomParticipant.updateMany({
        where: { roomId: room.id, userId: event.participant.identity },
        data: { status: 'JOINED', joinedAt: new Date() },
      });
    }
    if (event.event === 'participant_left' && event.participant?.identity) {
      await prisma.videoRoomParticipant.updateMany({
        where: { roomId: room.id, userId: event.participant.identity },
        data: { status: 'LEFT', leftAt: new Date() },
      });
      if (room.sessionId) {
        const student = await prisma.studentProfile.findUnique({ where: { userId: event.participant.identity } });
        if (student) {
          await prisma.attendance.upsert({
            where: { sessionId_studentId: { sessionId: room.sessionId, studentId: student.id } },
            update: { status: 'PRESENT' },
            create: { sessionId: room.sessionId, studentId: student.id, status: 'PRESENT' },
          });
        }
      }
    }
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
