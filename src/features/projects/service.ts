import 'server-only';

import { validateCanvasDocument } from '@/lib/editor/validation';
import type { Database, Json } from '@/types/database';
import type { EditorDocument } from '@/types/editor';
import type { ServerAuthContext } from './server-auth';
import type { ProjectDetail, ProjectSummary } from './types';
import {
  buildAssetPath,
  buildThumbnailPath,
  parseAssetPath,
  THUMBNAIL_FILENAME,
  type CreateProjectPayload,
  type ImageData,
  type UpdateProjectPayload,
} from './validation';

type ProjectRow = Database['public']['Tables']['projects']['Row'];

type UploadedFile = {
  bucket: 'projects' | 'thumbnails';
  path: string;
};

export class ProjectError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
    this.name = 'ProjectError';
  }
}

function assetStoragePath(userId: string, projectId: string, filename: string): string {
  return `projects/${userId}/${projectId}/images/${filename}`;
}

function thumbnailStoragePath(userId: string, projectId: string): string {
  return `thumbnails/${userId}/${projectId}.png`;
}

function toSummary(row: ProjectRow): ProjectSummary {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    thumbnailUrl: row.thumbnail_url ? buildThumbnailPath(row.id) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDetail(row: ProjectRow): ProjectDetail {
  const checked = validateCanvasDocument(row.canvas_data);
  if (!checked.ok) {
    throw new ProjectError('Le projet enregistré est illisible.', 500);
  }
  return { ...toSummary(row), canvasData: checked.value };
}

async function uploadImage(
  ctx: ServerAuthContext,
  bucket: UploadedFile['bucket'],
  path: string,
  image: ImageData,
  upsert = false
): Promise<void> {
  const bytes = Uint8Array.from(image.bytes);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: image.mime });
  const { error } = await ctx.supabase.storage.from(bucket).upload(path, blob, {
    contentType: image.mime,
    upsert,
  });
  if (error) throw new ProjectError('Le stockage de la ressource a échoué.', 500);
}

async function cleanupUploads(ctx: ServerAuthContext, files: UploadedFile[]): Promise<void> {
  for (const file of files) {
    // Nettoyage best-effort : la ressource n'est jamais exposée si l'insertion échoue.
    await ctx.supabase.storage.from(file.bucket).remove([file.path]);
  }
}

function replaceSources(value: unknown, replacements: Map<string, string>): void {
  if (Array.isArray(value)) {
    for (const item of value) replaceSources(item, replacements);
    return;
  }
  if (typeof value !== 'object' || value === null) return;

  const record = value as Record<string, unknown>;
  if (typeof record.src === 'string') {
    const replacement = replacements.get(record.src);
    if (replacement) record.src = replacement;
  }
  for (const [key, nested] of Object.entries(record)) {
    if (key !== 'src') replaceSources(nested, replacements);
  }
}

function collectAssetPaths(value: unknown, projectId: string, found: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectAssetPaths(item, projectId, found);
    return;
  }
  if (typeof value !== 'object' || value === null) return;

  const record = value as Record<string, unknown>;
  if (typeof record.src === 'string') {
    const parsed = parseAssetPath(record.src);
    if (parsed?.projectId === projectId) found.add(parsed.filename);
  }
  for (const [key, nested] of Object.entries(record)) {
    if (key !== 'src') collectAssetPaths(nested, projectId, found);
  }
}

async function prepareDocument(
  ctx: ServerAuthContext,
  projectId: string,
  document: EditorDocument,
  dataImages: Array<{ src: string; data: ImageData }>,
  uploads: UploadedFile[]
): Promise<EditorDocument> {
  const prepared = JSON.parse(JSON.stringify(document)) as EditorDocument;
  const replacements = new Map<string, string>();

  for (const { src, data } of dataImages) {
    const assetId = crypto.randomUUID();
    const filename = `${assetId}.${data.extension}`;
    const path = assetStoragePath(ctx.userId, projectId, filename);
    await uploadImage(ctx, 'projects', path, data);
    uploads.push({ bucket: 'projects', path });
    replacements.set(src, buildAssetPath(projectId, assetId, data.extension));
  }

  replaceSources(prepared.objects, replacements);
  return prepared;
}

async function fetchOwnedRow(
  ctx: ServerAuthContext,
  projectId: string
): Promise<ProjectRow> {
  const { data, error } = await ctx.supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .eq('user_id', ctx.userId)
    .maybeSingle();

  if (error) throw new ProjectError('Lecture du projet impossible.', 500);
  if (!data) throw new ProjectError('Projet introuvable.', 404);
  return data as ProjectRow;
}

export async function listProjects(ctx: ServerAuthContext): Promise<ProjectSummary[]> {
  const { data, error } = await ctx.supabase
    .from('projects')
    .select('id, title, type, thumbnail_url, created_at, updated_at')
    .eq('user_id', ctx.userId)
    .order('updated_at', { ascending: false });

  if (error) throw new ProjectError('Liste des projets indisponible.', 500);
  return (data ?? []).map((row) => toSummary(row as ProjectRow));
}

export async function getProject(
  ctx: ServerAuthContext,
  projectId: string
): Promise<ProjectDetail> {
  return toDetail(await fetchOwnedRow(ctx, projectId));
}

export async function createProject(
  ctx: ServerAuthContext,
  payload: CreateProjectPayload
): Promise<ProjectDetail> {
  const projectId = crypto.randomUUID();
  const uploads: UploadedFile[] = [];

  try {
    const document = await prepareDocument(
      ctx,
      projectId,
      payload.document,
      payload.dataImages,
      uploads
    );

    const thumbnailPath = thumbnailStoragePath(ctx.userId, projectId);
    await uploadImage(ctx, 'thumbnails', thumbnailPath, payload.thumbnail, true);
    uploads.push({ bucket: 'thumbnails', path: thumbnailPath });

    const { data, error } = await ctx.supabase
      .from('projects')
      .insert({
        id: projectId,
        user_id: ctx.userId,
        title: payload.title,
        type: payload.type,
        canvas_data: document as unknown as Json,
        thumbnail_url: buildThumbnailPath(projectId),
      })
      .select('*')
      .single();

    if (error) throw new ProjectError('Création du projet impossible.', 500);
    return toDetail(data as ProjectRow);
  } catch (error) {
    await cleanupUploads(ctx, uploads);
    throw error;
  }
}

export async function updateProject(
  ctx: ServerAuthContext,
  projectId: string,
  payload: UpdateProjectPayload
): Promise<ProjectDetail> {
  const existing = await fetchOwnedRow(ctx, projectId);
  const uploads: UploadedFile[] = [];
  let removedFiles: UploadedFile[] = [];

  try {
    const update: Database['public']['Tables']['projects']['Update'] = {};

    if (payload.title !== undefined) update.title = payload.title;

    if (payload.document) {
      const document = await prepareDocument(
        ctx,
        projectId,
        payload.document,
        payload.dataImages ?? [],
        uploads
      );
      const previousPaths = new Set<string>();
      const nextPaths = new Set<string>();
      collectAssetPaths(existing.canvas_data, projectId, previousPaths);
      collectAssetPaths(document, projectId, nextPaths);
      removedFiles = [...previousPaths]
        .filter((filename) => !nextPaths.has(filename))
        .map((filename) => ({
          bucket: 'projects' as const,
          path: assetStoragePath(ctx.userId, projectId, filename),
        }));
      update.canvas_data = document as unknown as Json;
    }

    if (payload.thumbnail) {
      const path = thumbnailStoragePath(ctx.userId, projectId);
      await uploadImage(ctx, 'thumbnails', path, payload.thumbnail, true);
      uploads.push({ bucket: 'thumbnails', path });
      update.thumbnail_url = buildThumbnailPath(projectId);
    }

    const { data, error } = await ctx.supabase
      .from('projects')
      .update(update)
      .eq('id', projectId)
      .eq('user_id', ctx.userId)
      .select('*')
      .single();

    if (error) throw new ProjectError('Mise à jour du projet impossible.', 500);

    await cleanupUploads(ctx, removedFiles);
    return toDetail(data as ProjectRow);
  } catch (error) {
    await cleanupUploads(ctx, uploads);
    throw error;
  }
}

export async function deleteProject(ctx: ServerAuthContext, projectId: string): Promise<void> {
  const existing = await fetchOwnedRow(ctx, projectId);

  const { error } = await ctx.supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', ctx.userId);

  if (error) throw new ProjectError('Suppression du projet impossible.', 500);

  const assets = new Set<string>();
  collectAssetPaths(existing.canvas_data, projectId, assets);
  const files: UploadedFile[] = [...assets].map((filename) => ({
    bucket: 'projects',
    path: assetStoragePath(ctx.userId, projectId, filename),
  }));

  if (existing.thumbnail_url) {
    files.push({
      bucket: 'thumbnails',
      path: thumbnailStoragePath(ctx.userId, projectId),
    });
  }

  await cleanupUploads(ctx, files);
}

export async function createAssetUrl(
  ctx: ServerAuthContext,
  projectId: string,
  filename: string
): Promise<string> {
  await fetchOwnedRow(ctx, projectId);

  const isThumbnail = filename === THUMBNAIL_FILENAME;
  const bucket: UploadedFile['bucket'] = isThumbnail ? 'thumbnails' : 'projects';
  const path = isThumbnail
    ? thumbnailStoragePath(ctx.userId, projectId)
    : assetStoragePath(ctx.userId, projectId, filename);

  const { data, error } = await ctx.supabase.storage
    .from(bucket)
    .createSignedUrl(path, 300);

  if (error || !data?.signedUrl) {
    throw new ProjectError('Ressource introuvable.', 404);
  }
  return data.signedUrl;
}
