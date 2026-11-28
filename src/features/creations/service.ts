import 'server-only';

import type { ServerAuthContext } from '@/features/projects/server-auth';
import { discardUpload, getPendingUpload, markUploadUsed } from '@/features/uploads/service';
import { CREATIONS_BUCKET, isCreationImagePath } from '@/lib/storage/creations';
import { createServiceRoleClient } from '@/lib/supabase/service-role';
import type { Database, CreationType } from '@/types/database';
import { mapCreation } from './mapper';
import type { CreationItem } from './types';
import { createCreationSlug } from './validation';
import type { PublishCreationPayload, UpdateCreationPayload } from './validation';

type CreationRow = Database['public']['Tables']['creations']['Row'];
type UploadRow = Database['public']['Tables']['uploads']['Row'];
type ServiceClient = ReturnType<typeof createServiceRoleClient>;

export class CreationError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
    this.name = 'CreationError';
  }
}

function extensionFromMime(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  throw new CreationError('Format d’image publiée invalide.', 500);
}

async function validateCategory(
  service: ServiceClient,
  categoryId: string | null,
  type: CreationType
): Promise<void> {
  if (!categoryId) return;
  const { data, error } = await service
    .from('categories')
    .select('id, type, is_active')
    .eq('id', categoryId)
    .maybeSingle();

  if (error) throw new CreationError('Vérification de la catégorie impossible.', 500);
  if (
    !data ||
    !data.is_active ||
    (data.type !== 'both' && data.type !== type)
  ) {
    throw new CreationError('Catégorie inactive ou incompatible avec ce type.');
  }
}

async function validateProjectOwnership(
  ctx: ServerAuthContext,
  projectId: string | null
): Promise<void> {
  if (!projectId) return;
  const { data, error } = await ctx.supabase
    .from('projects')
    .select('id')
    .eq('id', projectId)
    .eq('user_id', ctx.userId)
    .maybeSingle();

  if (error) throw new CreationError('Vérification du projet impossible.', 500);
  if (!data) throw new CreationError('Projet introuvable.', 404);
}

export async function publishCreation(
  ctx: ServerAuthContext,
  payload: PublishCreationPayload
): Promise<CreationItem> {
  const service = createServiceRoleClient();
  const upload = await getPendingUpload(ctx, payload.uploadId);
  let creationId: string | null = null;
  let completed = false;

  try {
    if (upload.type !== payload.type) {
      throw new CreationError('L’upload ne correspond pas au type de la création.');
    }
    await validateCategory(service, payload.categoryId, payload.type);
    await validateProjectOwnership(ctx, payload.projectId);

    creationId = crypto.randomUUID();
    const { data, error } = await service
      .from('creations')
      .insert({
        id: creationId,
        user_id: ctx.userId,
        project_id: payload.projectId,
        category_id: payload.categoryId,
        title: payload.title,
        description: payload.description,
        type: payload.type,
        slug: createCreationSlug(payload.title),
        image_url: upload.image_url,
        thumbnail_url: upload.thumbnail_url,
        file_format: extensionFromMime(upload.mime_type),
        width: upload.width,
        height: upload.height,
        status: 'published',
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new CreationError('Publication impossible.', 500);
    }

    await markUploadUsed(upload.id, creationId);
    completed = true;
    return mapCreation(data as CreationRow);
  } catch (error) {
    // Toute validation ou insertion ratée laisse des fichiers orphelins : on les retire.
    // Si la création a été insérée mais non finalisée, on la supprime aussi.
    if (creationId && !completed) {
      await service.from('creations').delete().eq('id', creationId);
    }
    await discardUpload(upload).catch(() => undefined);
    throw error;
  }
}

async function getOwnedRow(ctx: ServerAuthContext, id: string): Promise<CreationRow> {
  const service = createServiceRoleClient();
  const { data, error } = await service
    .from('creations')
    .select('*')
    .eq('id', id)
    .eq('user_id', ctx.userId)
    .maybeSingle();

  if (error) throw new CreationError('Lecture de la création impossible.', 500);
  if (!data) throw new CreationError('Création introuvable.', 404);
  return data as CreationRow;
}

export async function updateCreation(
  ctx: ServerAuthContext,
  id: string,
  payload: UpdateCreationPayload
): Promise<CreationItem> {
  const existing = await getOwnedRow(ctx, id);
  const service = createServiceRoleClient();
  await validateCategory(service, payload.categoryId ?? null, existing.type);

  const update: Database['public']['Tables']['creations']['Update'] = {};
  if (payload.title !== undefined) update.title = payload.title;
  if (payload.description !== undefined) update.description = payload.description;
  if (payload.categoryId !== undefined) update.category_id = payload.categoryId;

  const { data, error } = await service
    .from('creations')
    .update(update)
    .eq('id', id)
    .eq('user_id', ctx.userId)
    .select('*')
    .single();

  if (error || !data) throw new CreationError('Mise à jour impossible.', 500);
  return mapCreation(data as CreationRow);
}

export async function deleteCreation(ctx: ServerAuthContext, id: string): Promise<void> {
  await getOwnedRow(ctx, id);
  const service = createServiceRoleClient();

  const { data: uploads, error: uploadsError } = await service
    .from('uploads')
    .select('*')
    .eq('creation_id', id);
  if (uploadsError) throw new CreationError('Lecture des ressources impossible.', 500);

  const { error } = await service
    .from('creations')
    .delete()
    .eq('id', id)
    .eq('user_id', ctx.userId);
  if (error) throw new CreationError('Suppression de la création impossible.', 500);

  for (const row of uploads ?? []) {
    await discardUpload(row as UploadRow);
  }
}

export type DownloadTarget = {
  slug: string;
  fileFormat: string;
  storagePath: string;
  mimeType: string;
};

/** Cible de téléchargement pour une création réellement publiée. */
export async function getDownloadTarget(id: string): Promise<DownloadTarget | null> {
  const service = createServiceRoleClient();
  const { data: creation, error } = await service
    .from('creations')
    .select('id, slug, file_format, status')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new CreationError('Lecture de la création impossible.', 500);
  if (!creation || creation.status !== 'published') return null;

  const { data: upload, error: uploadError } = await service
    .from('uploads')
    .select('storage_path, mime_type')
    .eq('creation_id', id)
    .eq('status', 'used')
    .maybeSingle();

  if (uploadError) throw new CreationError('Ressource introuvable.', 500);
  if (!upload || !isCreationImagePath(upload.storage_path)) return null;

  return {
    slug: creation.slug,
    fileFormat: creation.file_format,
    storagePath: upload.storage_path,
    mimeType: upload.mime_type,
  };
}

/** Comptage par fonction SECURITY DEFINER et trigger : jamais d'écriture client. */
export async function recordDownload(idempotencyKey: string, creationId: string): Promise<boolean> {
  const service = createServiceRoleClient();
  const { data, error } = await service.rpc('record_download', {
    p_idempotency_key: idempotencyKey,
    p_creation_id: creationId,
  });
  if (error) throw new CreationError('Enregistrement du téléchargement impossible.', 500);
  return Boolean(data);
}

export async function downloadCreationFile(storagePath: string): Promise<Uint8Array> {
  const service = createServiceRoleClient();
  const { data, error } = await service.storage.from(CREATIONS_BUCKET).download(storagePath);
  if (error || !data) throw new CreationError('Fichier introuvable.', 404);
  return new Uint8Array(await data.arrayBuffer());
}
