import { requireUser } from '@/lib/auth';
import { readPrivateFile } from '@/lib/storage';
import { AppError, jsonError } from '@/lib/http';
import { isStaff } from '@/lib/permissions';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const file = await readPrivateFile(id, user.id, isStaff(user.role) || user.role === 'ACADEMIC_SUPERVISOR');
    if (!file.bytes) throw new AppError(404, 'FILE_NOT_FOUND', 'الملف غير موجود.');
    return new Response(Buffer.from(file.bytes), {
      headers: {
        'content-type': file.mimeType,
        'content-disposition': `${file.mimeType.startsWith('audio/') ? 'inline' : 'attachment'}; filename="${encodeURIComponent(file.originalName)}"`,
        'cache-control': 'private, no-store',
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
