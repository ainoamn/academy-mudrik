import { NotificationChannel } from '@prisma/client';
import { prisma } from '../prisma';
import { sendEmail } from '../mail';
import { sendWhatsApp } from '../whatsapp';

export async function notifyUser(input: {
  userId: string;
  title: string;
  body: string;
  channels?: NotificationChannel[];
}) {
  const channels = input.channels ?? ['IN_APP'];
  const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { email: true, phone: true } });
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      title: input.title,
      body: input.body,
      channel: channels[0] ?? 'IN_APP',
      sentAt: new Date(),
    },
  });

  for (const channel of channels) {
    let status: 'SENT' | 'SKIPPED' | 'FAILED' = 'SENT';
    let lastError: string | undefined;
    if (channel === 'EMAIL') {
      if (!user?.email) {
        status = 'SKIPPED';
        lastError = 'EMAIL_MISSING';
      } else {
        const result = await sendEmail({ to: user.email, subject: input.title, text: input.body });
        status = result.status;
        lastError = 'error' in result ? result.error : undefined;
      }
    }
    if (channel === 'WHATSAPP') {
      if (!user?.phone) {
        status = 'SKIPPED';
        lastError = 'WHATSAPP_NO_PHONE';
      } else {
        const result = await sendWhatsApp({ to: user.phone, text: `${input.title}\n${input.body}` });
        status = result.status;
        lastError = 'error' in result ? result.error : undefined;
      }
    }
    await prisma.notificationDelivery.create({
      data: {
        notificationId: notification.id,
        userId: input.userId,
        channel,
        status,
        attempts: 1,
        lastError,
        sentAt: status === 'SENT' ? new Date() : undefined,
      },
    });
  }

  return notification;
}
