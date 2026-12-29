import { jsonError, jsonOk, AppError, getClientIp } from '@/lib/http';
import { enforceRateLimit } from '@/lib/rate-limit';
import { parseLocale } from '@/lib/i18n/locale';
import { answerWithModel } from '@/lib/assistant';

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`assistant:${getClientIp(request)}`, 20, 10 * 60 * 1000);
    const body = await request.json().catch(() => ({}));
    const message = String(body.message || '').trim();
    if (message.length < 2) throw new AppError(400, 'EMPTY', 'اكتب سؤالاً أوضح.');
    if (message.length > 500) throw new AppError(400, 'TOO_LONG', 'السؤال أطول من الحد المسموح.');
    const locale = parseLocale(body.locale);
    const result = await answerWithModel(message, locale);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
