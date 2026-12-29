import { jsonError, jsonOk, getClientIp, AppError } from '@/lib/http';
import { storePrivateFile } from '@/lib/storage';
import { enforceRateLimit } from '@/lib/rate-limit';

const ALLOWED = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/x-m4a', 'video/webm'];

export async function POST(request: Request) {
  try {
    await enforceRateLimit(`files:${getClientIp(request)}`, 12, 60 * 60 * 1000);
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new AppError(400, 'FILE_REQUIRED', 'أرفق ملف التلاوة.');
    if (file.size > 5 * 1024 * 1024) throw new AppError(400, 'FILE_TOO_LARGE', 'حجم الملف يتجاوز 5 ميغابايت.');
    if (file.type && !ALLOWED.includes(file.type) && !file.type.startsWith('audio/')) {
      throw new AppError(400, 'INVALID_FILE', 'ارفع ملفاً صوتياً للتلاوة.');
    }
    const stored = await storePrivateFile({
      originalName: file.name || 'recitation.webm',
      mimeType: file.type || 'audio/webm',
      buffer: Buffer.from(await file.arrayBuffer()),
    });
    return jsonOk({ fileId: stored.id }, 201);
  } catch (error) {
    return jsonError(error);
  }
}
