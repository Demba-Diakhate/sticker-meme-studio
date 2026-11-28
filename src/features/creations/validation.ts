import type { CreationType } from '@/types/database';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const CREATION_TITLE_MAX = 150;
export const CREATION_DESCRIPTION_MAX = 500;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type PublishCreationPayload = {
  title: string;
  description: string | null;
  type: CreationType;
  uploadId: string;
  projectId: string | null;
  categoryId: string | null;
};

export type UpdateCreationPayload = {
  title?: string;
  description?: string | null;
  categoryId?: string | null;
};

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function validateTitle(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') return fail<string>('Titre invalide.');
  const title = raw.trim();
  if (!title || title.length > CREATION_TITLE_MAX || title.includes('\u0000')) {
    return fail<string>(`Le titre doit contenir entre 1 et ${CREATION_TITLE_MAX} caractères.`);
  }
  return { ok: true, value: title };
}

export function validateDescription(raw: unknown): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string' || raw.length > CREATION_DESCRIPTION_MAX || raw.includes('\u0000')) {
    return fail<string | null>(`La description ne peut pas dépasser ${CREATION_DESCRIPTION_MAX} caractères.`);
  }
  return { ok: true, value: raw.trim() || null };
}

function validateOptionalUuid(raw: unknown, label: string): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string' || !isUuid(raw)) {
    return fail<string | null>(`${label} invalide.`);
  }
  return { ok: true, value: raw };
}

/** Le slug est toujours généré par le serveur : le client ne peut pas l'imposer. */
export function createCreationSlug(title: string, suffix?: string): string {
  const base =
    title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/g, '') || 'creation';
  const token = (suffix ?? globalThis.crypto?.randomUUID?.() ?? '00000000').slice(0, 8).toLowerCase();
  return `${base}-${token}`;
}

export function validatePublishCreationPayload(
  raw: unknown
): ValidationResult<PublishCreationPayload> {
  if (!isRecord(raw)) return fail<PublishCreationPayload>('Requête invalide.');
  for (const key of Object.keys(raw)) {
    if (!['title', 'description', 'type', 'uploadId', 'projectId', 'categoryId'].includes(key)) {
      return fail<PublishCreationPayload>(`Champ « ${key} » non autorisé.`);
    }
  }

  const title = validateTitle(raw.title);
  if (!title.ok) return fail<PublishCreationPayload>(title.error);
  const description = validateDescription(raw.description);
  if (!description.ok) return fail<PublishCreationPayload>(description.error);
  if (raw.type !== 'meme' && raw.type !== 'sticker') {
    return fail<PublishCreationPayload>('Type de création invalide.');
  }
  if (typeof raw.uploadId !== 'string' || !isUuid(raw.uploadId)) {
    return fail<PublishCreationPayload>('Identifiant d’upload invalide.');
  }
  const projectId = validateOptionalUuid(raw.projectId, 'Projet');
  if (!projectId.ok) return fail<PublishCreationPayload>(projectId.error);
  const categoryId = validateOptionalUuid(raw.categoryId, 'Catégorie');
  if (!categoryId.ok) return fail<PublishCreationPayload>(categoryId.error);

  return {
    ok: true,
    value: {
      title: title.value,
      description: description.value,
      type: raw.type,
      uploadId: raw.uploadId,
      projectId: projectId.value,
      categoryId: categoryId.value,
    },
  };
}

export function validateUpdateCreationPayload(
  raw: unknown
): ValidationResult<UpdateCreationPayload> {
  if (!isRecord(raw)) return fail<UpdateCreationPayload>('Requête invalide.');
  for (const key of Object.keys(raw)) {
    if (!['title', 'description', 'categoryId'].includes(key)) {
      return fail<UpdateCreationPayload>(`Champ « ${key} » non autorisé.`);
    }
  }
  if (Object.keys(raw).length === 0) {
    return fail<UpdateCreationPayload>('Aucune modification fournie.');
  }

  const payload: UpdateCreationPayload = {};
  if ('title' in raw) {
    const title = validateTitle(raw.title);
    if (!title.ok) return fail<UpdateCreationPayload>(title.error);
    payload.title = title.value;
  }
  if ('description' in raw) {
    const description = validateDescription(raw.description);
    if (!description.ok) return fail<UpdateCreationPayload>(description.error);
    payload.description = description.value;
  }
  if ('categoryId' in raw) {
    const categoryId = validateOptionalUuid(raw.categoryId, 'Catégorie');
    if (!categoryId.ok) return fail<UpdateCreationPayload>(categoryId.error);
    payload.categoryId = categoryId.value;
  }
  return { ok: true, value: payload };
}

export function validateIdempotencyKey(raw: string | null): ValidationResult<string> {
  if (!raw || !isUuid(raw)) {
    return fail<string>('En-tête Idempotency-Key invalide : UUID attendu.');
  }
  return { ok: true, value: raw };
}

export function isCreationSlug(value: string): boolean {
  return value.length > 0 && value.length <= 180 && SLUG_PATTERN.test(value);
}
