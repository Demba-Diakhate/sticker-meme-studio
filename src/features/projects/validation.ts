import { EDITOR_LIMITS } from '../../lib/editor/constants.ts';
import {
  validateCanvasDocument,
  type ValidationResult,
} from '../../lib/editor/validation.ts';
import type { EditorDocument } from '../../types/editor.ts';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ASSET_FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpe?g|webp)$/i;
const ASSET_PATH_PATTERN =
  /^\/api\/projects\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpe?g|webp)$/i;
const IMAGE_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

export const THUMBNAIL_MAX_BYTES = 2 * 1024 * 1024;
export const THUMBNAIL_FILENAME = 'thumbnail.png';

export type ImageData = {
  mime: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
  bytes: Uint8Array;
  byteLength: number;
};

export type ProjectDocumentInput = {
  document: EditorDocument;
  dataImages: Array<{ src: string; data: ImageData }>;
};

export type CreateProjectPayload = {
  title: string;
  type: 'meme' | 'sticker';
  document: EditorDocument;
  dataImages: Array<{ src: string; data: ImageData }>;
  thumbnail: ImageData;
};

export type UpdateProjectPayload = {
  title?: string;
  document?: EditorDocument;
  dataImages?: Array<{ src: string; data: ImageData }>;
  thumbnail?: ImageData;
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

export function isAssetFilename(value: string): boolean {
  return ASSET_FILENAME_PATTERN.test(value);
}

/** Construit le chemin interne d'une ressource privée ; jamais une URL publique. */
export function buildAssetPath(
  projectId: string,
  assetId: string,
  extension: ImageData['extension']
): string {
  return `/api/projects/assets/${projectId}/${assetId}.${extension}`;
}

export function buildThumbnailPath(projectId: string): string {
  return `/api/projects/assets/${projectId}/${THUMBNAIL_FILENAME}`;
}

export function parseAssetPath(
  path: string
): { projectId: string; filename: string } | null {
  if (!ASSET_PATH_PATTERN.test(path)) return null;
  const parts = path.split('/');
  return { projectId: parts[4], filename: parts[5] };
}

export function parseImageDataUrl(
  raw: string,
  maxBytes = EDITOR_LIMITS.maxImageBytes
): ValidationResult<ImageData> {
  const match = IMAGE_DATA_URL_PATTERN.exec(raw);
  if (!match) return fail<ImageData>('Image invalide : data URL PNG, WEBP ou JPEG attendue.');

  let bytes: Uint8Array;
  try {
    const binary = atob(match[2]);
    bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return fail<ImageData>('Image invalide : données corrompues.');
  }

  if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
    return fail<ImageData>(`Image trop volumineuse (${Math.floor(maxBytes / 1024 / 1024)} Mo maximum).`);
  }

  const mimeBySegment: Record<string, ImageData['mime']> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
  };
  const extensionBySegment: Record<string, ImageData['extension']> = {
    png: 'png',
    jpeg: 'jpg',
    webp: 'webp',
  };

  return {
    ok: true,
    value: {
      mime: mimeBySegment[match[1]],
      extension: extensionBySegment[match[1]],
      bytes,
      byteLength: bytes.byteLength,
    },
  };
}

function collectDataUrls(value: unknown, found: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectDataUrls(item, found);
    return;
  }
  if (!isRecord(value)) return;
  if (typeof value.src === 'string' && value.src.startsWith('data:image/')) {
    found.add(value.src);
  }
  for (const [key, nested] of Object.entries(value)) {
    if (key === 'src') continue;
    collectDataUrls(nested, found);
  }
}

/** Valide le document et décode une seule fois chaque image embarquée. */
export function validateProjectDocument(raw: unknown): ValidationResult<ProjectDocumentInput> {
  const checked = validateCanvasDocument(raw);
  if (!checked.ok) return fail<ProjectDocumentInput>(checked.error);

  const serialized = JSON.stringify(checked.value);
  if (serialized.length > EDITOR_LIMITS.maxJsonLength) {
    return fail<ProjectDocumentInput>('Document JSON trop volumineux.');
  }

  const sources = new Set<string>();
  collectDataUrls(checked.value.objects, sources);

  const dataImages: Array<{ src: string; data: ImageData }> = [];
  for (const src of sources) {
    const parsed = parseImageDataUrl(src);
    if (!parsed.ok) return fail<ProjectDocumentInput>(parsed.error);
    dataImages.push({ src, data: parsed.value });
  }

  return { ok: true, value: { document: checked.value, dataImages } };
}

export function validateProjectTitle(raw: unknown): ValidationResult<string> {
  if (typeof raw !== 'string') return fail<string>('Titre invalide.');
  const title = raw.trim();
  if (!title || title.length > 150 || title.includes('\u0000')) {
    return fail<string>('Le titre doit contenir entre 1 et 150 caractères.');
  }
  return { ok: true, value: title };
}

export function validateCreateProjectPayload(raw: unknown): ValidationResult<CreateProjectPayload> {
  if (!isRecord(raw)) return fail<CreateProjectPayload>('Requête invalide.');
  for (const key of Object.keys(raw)) {
    if (!['title', 'type', 'canvasData', 'thumbnail'].includes(key)) {
      return fail<CreateProjectPayload>(`Champ « ${key} » non autorisé.`);
    }
  }

  const title = validateProjectTitle(raw.title);
  if (!title.ok) return fail<CreateProjectPayload>(title.error);
  if (raw.type !== 'meme' && raw.type !== 'sticker') {
    return fail<CreateProjectPayload>('Type de projet invalide.');
  }

  const document = validateProjectDocument(raw.canvasData);
  if (!document.ok) return fail<CreateProjectPayload>(document.error);
  if (document.value.document.mode !== raw.type) {
    return fail<CreateProjectPayload>('Le type du projet ne correspond pas au document.');
  }

  if (typeof raw.thumbnail !== 'string') {
    return fail<CreateProjectPayload>('Miniature manquante.');
  }
  const thumbnail = parseImageDataUrl(raw.thumbnail, THUMBNAIL_MAX_BYTES);
  if (!thumbnail.ok) return fail<CreateProjectPayload>(thumbnail.error);
  if (thumbnail.value.mime !== 'image/png') {
    return fail<CreateProjectPayload>('La miniature doit être un PNG.');
  }

  return {
    ok: true,
    value: {
      title: title.value,
      type: raw.type,
      document: document.value.document,
      dataImages: document.value.dataImages,
      thumbnail: thumbnail.value,
    },
  };
}

export function validateUpdateProjectPayload(raw: unknown): ValidationResult<UpdateProjectPayload> {
  if (!isRecord(raw)) return fail<UpdateProjectPayload>('Requête invalide.');
  for (const key of Object.keys(raw)) {
    if (!['title', 'canvasData', 'thumbnail'].includes(key)) {
      return fail<UpdateProjectPayload>(`Champ « ${key} » non autorisé.`);
    }
  }
  if (!('title' in raw) && !('canvasData' in raw) && !('thumbnail' in raw)) {
    return fail<UpdateProjectPayload>('Aucune modification fournie.');
  }

  const payload: UpdateProjectPayload = {};

  if ('title' in raw) {
    const title = validateProjectTitle(raw.title);
    if (!title.ok) return fail<UpdateProjectPayload>(title.error);
    payload.title = title.value;
  }

  if ('canvasData' in raw) {
    const document = validateProjectDocument(raw.canvasData);
    if (!document.ok) return fail<UpdateProjectPayload>(document.error);
    payload.document = document.value.document;
    payload.dataImages = document.value.dataImages;
  }

  if ('thumbnail' in raw) {
    if (typeof raw.thumbnail !== 'string') {
      return fail<UpdateProjectPayload>('Miniature invalide.');
    }
    const thumbnail = parseImageDataUrl(raw.thumbnail, THUMBNAIL_MAX_BYTES);
    if (!thumbnail.ok) return fail<UpdateProjectPayload>(thumbnail.error);
    if (thumbnail.value.mime !== 'image/png') {
      return fail<UpdateProjectPayload>('La miniature doit être un PNG.');
    }
    payload.thumbnail = thumbnail.value;
  }

  return { ok: true, value: payload };
}
