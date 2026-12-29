import { createHash } from 'crypto';
import { prisma } from '../prisma';
import { AppError } from '../http';

const MAX_BYTES = 5 * 1024 * 1024;

export async function storePrivateFile(input: {
  ownerUserId?: string;
  applicationId?: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}) {
  if (input.buffer.byteLength > MAX_BYTES) {
    throw new AppError(400, 'FILE_TOO_LARGE', 'حجم الملف يتجاوز الحد المسموح (5 ميغابايت).');
  }
  const checksum = createHash('sha256').update(input.buffer).digest('hex');
  const storageKey = `private/${Date.now()}-${checksum.slice(0, 16)}`;
  return prisma.fileAsset.create({
    data: {
      ownerUserId: input.ownerUserId,
      applicationId: input.applicationId,
      originalName: input.originalName,
      mimeType: input.mimeType,
      sizeBytes: input.buffer.byteLength,
      storageKey,
      checksum,
      bytes: Uint8Array.from(input.buffer),
      visibility: 'PRIVATE',
    },
  });
}

export async function readPrivateFile(fileId: string, userId: string, canStaffAccess: boolean) {
  const file = await prisma.fileAsset.findUnique({ where: { id: fileId } });
  if (!file || !file.bytes) throw new AppError(404, 'FILE_NOT_FOUND', 'الملف غير موجود.');
  if (file.ownerUserId !== userId && !canStaffAccess) {
    throw new AppError(403, 'FORBIDDEN', 'ليست لديك صلاحية الاطلاع على هذا الملف.');
  }
  await prisma.fileAccessLog.create({
    data: { fileId, userId, action: 'DOWNLOAD' },
  });
  return file;
}
