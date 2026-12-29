import { NotificationChannel } from '@prisma/client';
import { prisma } from '../prisma';

export async function notifyUser(input: {
  userId: string;
  title: string;
  body: string;
  channels?: NotificationChannel[];
}) {
  const channels = input.channels ?? ['IN_APP'];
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
    if (channel === 'EMAIL' && !process.env.SMTP_HOST) {
      status = 'SKIPPED';
      lastError = 'EMAIL_NOT_CONFIGURED';
    }
    if (channel === 'WHATSAPP' && !process.env.WHATSAPP_API_TOKEN) {
      status = 'SKIPPED';
      lastError = 'WHATSAPP_NOT_CONFIGURED';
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
