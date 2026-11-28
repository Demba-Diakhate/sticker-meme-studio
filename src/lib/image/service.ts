import 'server-only';

import sharp, { type Metadata } from 'sharp';
import {
  detectImageFormat,
  PUBLIC_IMAGE_LIMITS,
  validateInspectedImage,
  type CreationMediaType,
  type ValidatedImage,
} from './validation';

export class ImageProcessingError extends Error {
  constructor(
    message: string,
    readonly status = 400
  ) {
    super(message);
    this.name = 'ImageProcessingError';
  }
}

export type ProcessedImage = ValidatedImage & {
  imageBytes: Uint8Array;
  thumbnailBytes: Uint8Array;
};

/**
 * Valide réellement les octets reçus : la signature binaire est comparée au
 * format détecté par Sharp, puis les dimensions et la transparence sont bornees.
 * Aucune confiance n'est accordée au nom de fichier ou au Content-Type fourni.
 */
export async function processUploadedImage(
  bytes: Uint8Array,
  type: CreationMediaType
): Promise<ProcessedImage> {
  const detectedFormat = detectImageFormat(bytes);
  if (!detectedFormat) {
    throw new ImageProcessingError('Signature d’image invalide.');
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(Buffer.from(bytes), {
      failOn: 'error',
      limitInputPixels: PUBLIC_IMAGE_LIMITS.maxDimension ** 2,
    }).metadata();
  } catch {
    throw new ImageProcessingError('Image illisible ou trop grande.');
  }

  const checked = validateInspectedImage({
    byteLength: bytes.byteLength,
    detectedFormat,
    decoderFormat: metadata.format,
    width: metadata.width,
    height: metadata.height,
    hasAlpha: metadata.hasAlpha,
    type,
  });
  if (!checked.ok) throw new ImageProcessingError(checked.error);

  let thumbnailBytes: Buffer;
  try {
    thumbnailBytes = await sharp(Buffer.from(bytes), {
      failOn: 'error',
      limitInputPixels: PUBLIC_IMAGE_LIMITS.maxDimension ** 2,
    })
      .resize({
        width: PUBLIC_IMAGE_LIMITS.thumbnailSize,
        height: PUBLIC_IMAGE_LIMITS.thumbnailSize,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .png({ compressionLevel: 9 })
      .toBuffer();
  } catch {
    throw new ImageProcessingError('Miniature impossible à générer.');
  }

  return {
    ...checked.value,
    imageBytes: bytes,
    thumbnailBytes: new Uint8Array(thumbnailBytes),
  };
}
