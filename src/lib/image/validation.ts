export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export type CreationMediaType = 'meme' | 'sticker';
export type ImageFormat = 'png' | 'jpeg' | 'webp';
export type ImageExtension = 'png' | 'jpg' | 'webp';
export type ImageMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

export const PUBLIC_IMAGE_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  minDimension: 64,
  maxDimension: 4096,
  thumbnailSize: 400,
} as const;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

function matches(bytes: Uint8Array, offset: number, expected: readonly number[]): boolean {
  if (bytes.length < offset + expected.length) return false;
  return expected.every((byte, index) => bytes[offset + index] === byte);
}

/** Détecte le format réel à partir de la signature binaire, jamais du nom fourni. */
export function detectImageFormat(bytes: Uint8Array): ImageFormat | null {
  if (matches(bytes, 0, PNG_SIGNATURE)) return 'png';
  if (matches(bytes, 0, JPEG_SIGNATURE)) return 'jpeg';
  if (
    matches(bytes, 0, [...'RIFF'].map((character) => character.charCodeAt(0))) &&
    matches(bytes, 8, [...'WEBP'].map((character) => character.charCodeAt(0)))
  ) {
    return 'webp';
  }
  return null;
}

const IMAGE_METADATA: Record<
  ImageFormat,
  { extension: ImageExtension; mimeType: ImageMimeType }
> = {
  png: { extension: 'png', mimeType: 'image/png' },
  jpeg: { extension: 'jpg', mimeType: 'image/jpeg' },
  webp: { extension: 'webp', mimeType: 'image/webp' },
};

export type InspectedImage = {
  byteLength: number;
  detectedFormat: ImageFormat | null;
  decoderFormat: string | undefined;
  width: number | undefined;
  height: number | undefined;
  hasAlpha: boolean | undefined;
  type: CreationMediaType;
};

export type ValidatedImage = {
  format: ImageFormat;
  extension: ImageExtension;
  mimeType: ImageMimeType;
  width: number;
  height: number;
};

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

/**
 * Confronte la signature binaire aux métadonnées du décodeur et aux limites du
 * bucket public. Un sticker doit être carré et porter un canal alpha.
 */
export function validateInspectedImage(input: InspectedImage): ValidationResult<ValidatedImage> {
  if (!input.detectedFormat) return fail<ValidatedImage>('Format d’image non reconnu.');
  if (input.decoderFormat !== input.detectedFormat) {
    return fail<ValidatedImage>('La signature de l’image ne correspond pas à son contenu.');
  }

  const { byteLength, width, height, type } = input;
  if (!Number.isInteger(byteLength) || byteLength < 1 || byteLength > PUBLIC_IMAGE_LIMITS.maxBytes) {
    return fail<ValidatedImage>(`Image trop volumineuse (5 Mo maximum).`);
  }
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width === undefined ||
    height === undefined ||
    width < PUBLIC_IMAGE_LIMITS.minDimension ||
    height < PUBLIC_IMAGE_LIMITS.minDimension ||
    width > PUBLIC_IMAGE_LIMITS.maxDimension ||
    height > PUBLIC_IMAGE_LIMITS.maxDimension
  ) {
    return fail<ValidatedImage>('Dimensions d’image non autorisées (64 à 4096 px).');
  }

  if (type === 'sticker') {
    if (input.detectedFormat === 'jpeg' || input.hasAlpha !== true) {
      return fail<ValidatedImage>('Un sticker doit être un PNG ou WEBP avec transparence.');
    }
    if (width !== height) {
      return fail<ValidatedImage>('Un sticker doit être carré.');
    }
  }

  return {
    ok: true,
    value: { format: input.detectedFormat, ...IMAGE_METADATA[input.detectedFormat], width, height },
  };
}

/** Nom généré par le serveur : aucune partie du nom client n'est conservée. */
export function buildCreationImagePath(
  type: CreationMediaType,
  userId: string,
  uploadId: string,
  extension: ImageExtension
): string {
  return `creations/${type}/${userId}/${uploadId}.${extension}`;
}

export function buildCreationThumbnailPath(
  type: CreationMediaType,
  userId: string,
  uploadId: string
): string {
  return `creations/${type}/${userId}/${uploadId}-thumb.png`;
}
