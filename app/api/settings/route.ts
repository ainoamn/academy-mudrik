import { requireUser } from '@/lib/auth';
import { jsonError, jsonOk, AppError } from '@/lib/http';
import { canManageUsers } from '@/lib/permissions';

export async function GET() {
  try {
    const user = await requireUser();
    if (!canManageUsers(user.role)) throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية الإعدادات.');
    return jsonOk({
      integrations: {
        livekit: Boolean(process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET),
        whatsapp: Boolean(process.env.WHATSAPP_API_TOKEN),
        email: Boolean(process.env.SMTP_HOST),
        payments: process.env.PAYMENT_PROVIDER || 'manual',
        bhd: Boolean(process.env.BHD_OAUTH_CLIENT_ID),
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
