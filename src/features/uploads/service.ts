import 'server-only';

import type { ServerAuthContext } from '@/features/projects/server-auth';
import { ImageProcessingError, processUploadedImage } from '@/lib/image/service';
import {
  buildCreationImagePath,
  buildCreationThumbnailPath,
  PUBLIC_IMAGE_LIMITS,
  type CreationMediaType,
} from '@/lib/image/validation';
import { CREATIONS_BUCKET } from '@/lib/storage/creations';
import { createServiceRoleClient } from '@/lib/supabase/service-role';
import type { Database } from '@/types/database';

type UploadRow = Database['public']['Tables']['uploads']['Row'];
type ServiceClient = ReturnType<typeof createServiceRoleClient>;

export type UploadItem = {
  id: string;
  type: CreationMediaType;
  imageUrl: string;
  thumbnailUrl: string;
  format: string;
  mimeType: string;
  width: number;
  height: number;
  byteLength: number;
};

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
    this.name = 'UploadError';
  }
}

function toBlob(bytes: Uint8Array, mimeType: string): Blob {
  const copy = bytes.slice();
  return new Blob([copy.buffer as ArrayBuffer], { type: mimeType });
}

function toItem(row: UploadRow): UploadItem {
  return {
    id: row.id,
    type: row.type,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url,
    format: row.mime_type === 'image/jpeg' ? 'jpg' : row.mime_type.split('/')[1],
    mimeType: row.mime_type,
    width: row.width,
    height: row.height,
    byteLength: row.byte_length,
  };
}

function publicUrl(service: ServiceClient, path: string): string {
  const { data } = service.storage.from(CREATIONS_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

async function removeFiles(service: ServiceClient, paths: string[]): Promise<void> {
  await service.storage.from(CREATIONS_BUCKET).remove(paths);
}

/** Supprime les fichiers et clôt le suivi : utilisé après tout échec de publication. */
export async function discardUpload(row: UploadRow): Promise<void> {
  const service = createServiceRoleClient();
  await removeFiles(service, [row.storage_path, row.thumbnail_path]);
  await service
    .from('uploads')
    .update({ status: 'deleted' })
    .eq('id', row.id)
    .neq('status', 'deleted');
}

export async function createUpload(
  ctx: ServerAuthContext,
  bytes: Uint8Array,
  type: CreationMediaType
): Promise<UploadItem> {
  if (bytes.byteLength > PUBLIC_IMAGE_LIMITS.maxBytes) {
    throw new UploadError('Image trop volumineuse (5 Mo maximum).');
  }

  let processed;
  try {
    processed = await processUploadedImage(bytes, type);
  } catch (error) {
    if (error instanceof ImageProcessingError) {
      throw new UploadError(error.message, error.status);
    }
    throw new UploadError('Image impossible à traiter.', 500);
  }

  const service = createServiceRoleClient();
  const uploadId = crypto.randomUUID();
  const imagePath = buildCreationImagePath(type, ctx.userId, uploadId, processed.extension);
  const thumbnailPath = buildCreationThumbnailPath(type, ctx.userId, uploadId);
  const imageUrl = publicUrl(service, imagePath);
  const thumbnailUrl = publicUrl(service, thumbnailPath);

  try {
    const { error: imageError } = await service.storage
      .from(CREATIONS_BUCKET)
      .upload(imagePath, toBlob(processed.imageBytes, processed.mimeType), {
        contentType: processed.mimeType,
        upsert: false,
      });
    if (imageError) throw new UploadError('Stockage de l’image impossible.', 500);

    const { error: thumbnailError } = await service.storage
      .from(CREATIONS_BUCKET)
      .upload(thumbnailPath, toBlob(processed.thumbnailBytes, 'image/png'), {
        contentType: 'image/png',
        upsert: false,
      });
    if (thumbnailError) throw new UploadError('Stockage de la miniature impossible.', 500);

    const { data, error } = await service
      .from('uploads')
      .insert({
        user_id: ctx.userId,
        type,
        storage_path: imagePath,
        thumbnail_path: thumbnailPath,
        image_url: imageUrl,
        thumbnail_url: thumbnailUrl,
        mime_type: processed.mimeType,
        width: processed.width,
        height: processed.height,
        byte_length: processed.imageBytes.byteLength,
      })
      .select('*')
      .single();
    if (error || !data) throw new UploadError('Enregistrement de l’upload impossible.', 500);

    return toItem(data as UploadRow);
  } catch (error) {
    await removeFiles(service, [imagePath, thumbnailPath]);
    throw error;
  }
}

export async function getOwnedUpload(
  ctx: ServerAuthContext,
  uploadId: string
): Promise<UploadRow> {
  const service = createServiceRoleClient();
  const { data, error } = await service
    .from('uploads')
    .select('*')
    .eq('id', uploadId)
    .eq('user_id', ctx.userId)
    .maybeSingle();

  if (error) throw new UploadError('Lecture de l’upload impossible.', 500);
  if (!data) throw new UploadError('Upload introuvable.', 404);
  return data as UploadRow;
}

export async function getPendingUpload(
  ctx: ServerAuthContext,
  uploadId: string
): Promise<UploadRow> {
  const row = await getOwnedUpload(ctx, uploadId);
  if (row.status !== 'pending') {
    throw new UploadError('Cet upload n’est plus disponible.', 409);
  }
  return row;
}

export async function markUploadUsed(uploadId: string, creationId: string): Promise<void> {
  const service = createServiceRoleClient();
  const { error } = await service
    .from('uploads')
    .update({ status: 'used', creation_id: creationId, used_at: new Date().toISOString() })
    .eq('id', uploadId)
    .eq('status', 'pending');
  if (error) throw new UploadError('Mise à jour de l’upload impossible.', 500);
}

export async function deletePendingUpload(
  ctx: ServerAuthContext,
  uploadId: string
): Promise<void> {
  const row = await getOwnedUpload(ctx, uploadId);
  if (row.status !== 'pending') {
    throw new UploadError('Seul un upload en attente peut être supprimé.', 409);
  }
  await discardUpload(row);
}
