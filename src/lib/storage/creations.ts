/**
 * Noms et chemins du bucket public `creations`.
 *
 * Les miniatures de projets restent dans le bucket privé `thumbnails` (Phase 4) :
 * seules les créations publiées utilisent ce bucket public, image et miniature.
 */

export const CREATIONS_BUCKET = 'creations';

const UUID_SOURCE =
  '[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const CREATION_PATH_PATTERN = new RegExp(
  `^creations/(?:meme|sticker)/${UUID_SOURCE}/${UUID_SOURCE}\\.(?:png|jpe?g|webp)$`,
  'i'
);
const THUMBNAIL_PATH_PATTERN = new RegExp(
  `^creations/(?:meme|sticker)/${UUID_SOURCE}/${UUID_SOURCE}-thumb\\.png$`,
  'i'
);

export function isCreationImagePath(path: string): boolean {
  return CREATION_PATH_PATTERN.test(path);
}

export function isCreationThumbnailPath(path: string): boolean {
  return THUMBNAIL_PATH_PATTERN.test(path);
}
