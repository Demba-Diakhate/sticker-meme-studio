import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_OBJECT_PROPERTIES,
  ALLOWED_OBJECT_TYPES,
  EDITOR_DOCUMENT_VERSION,
  EDITOR_LIMITS,
  TEXT_ALIGNMENTS,
} from './constants.ts';
import type { EditorDocument, ShadowValue, TextAlignValue } from '@/types/editor';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const allowedTypes = new Set<string>(ALLOWED_OBJECT_TYPES);
const allowedProperties = new Set<string>(ALLOWED_OBJECT_PROPERTIES);
const allowedMime = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);
const dangerousFragments = ['blob:', 'javascript:', 'data:text/html', 'vbscript:'];
const backgroundPattern = /^(?:|transparent|#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))$/;
// Ressources privées servies par l'API projects : jamais de blob: ni d'URL signée figée.
const projectAssetPattern =
  /^\/api\/projects\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:png|jpe?g|webp)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

function containsDangerousFragment(value: unknown): boolean {
  if (typeof value === 'string') {
    return dangerousFragments.some((fragment) => value.toLowerCase().includes(fragment));
  }
  if (Array.isArray(value)) {
    return value.some(containsDangerousFragment);
  }
  if (isRecord(value)) {
    return Object.values(value).some(containsDangerousFragment);
  }
  return false;
}

/** Vérifie toute source d'image, y compris dans les objets imbriqués (clipPath, styles). */
function validateNestedSources(value: unknown, index: number): ValidationResult<void> {
  if (Array.isArray(value)) {
    for (const item of value) {
      const result = validateNestedSources(item, index);
      if (!result.ok) return result;
    }
    return { ok: true, value: undefined };
  }
  if (!isRecord(value)) return { ok: true, value: undefined };

  for (const [key, nested] of Object.entries(value)) {
    if (key === 'src' && typeof nested === 'string') {
      const source = validateImageSource(nested);
      if (!source.ok) return fail(`Source d’image invalide dans l’objet ${index + 1}.`);
      continue;
    }
    const result = validateNestedSources(nested, index);
    if (!result.ok) return result;
  }
  return { ok: true, value: undefined };
}

/** Valide un fichier image local avant tout décodage par le navigateur. */
export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): ValidationResult<void> {
  if (!allowedMime.has(file.type)) {
    return fail('Ce fichier n’est pas une image valide (PNG, JPG ou WebP).');
  }
  if (file.size <= 0 || file.size > EDITOR_LIMITS.maxImageBytes) {
    return fail('Fichier trop lourd (8 Mo maximum).');
  }
  if (file.name.length > 200 || file.name.includes('\u0000')) {
    return fail('Nom de fichier invalide.');
  }
  return { ok: true, value: undefined };
}

/** Valide les dimensions d'une image décodée ou d'un canvas. */
export function validateDimensions(width: number, height: number): ValidationResult<void> {
  const { minDimension, maxImageDimension, maxDimension } = EDITOR_LIMITS;
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < minDimension ||
    height < minDimension ||
    width > maxImageDimension ||
    height > maxDimension
  ) {
    return fail('Dimensions non autorisées (64 à 4096 pixels).');
  }
  return { ok: true, value: undefined };
}

/** Bornes des documents, distinctes de celles des images importées. */
export function validateCanvasDimensions(width: number, height: number): ValidationResult<void> {
  const { minCanvasDimension, maxDimension } = EDITOR_LIMITS;
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < minCanvasDimension ||
    height < minCanvasDimension ||
    width > maxDimension ||
    height > maxDimension
  ) {
    return fail('Dimensions non autorisées (50 à 4096 pixels).');
  }
  return { ok: true, value: undefined };
}

/**
 * Accepte uniquement les URL HTTPS publiques. Les URL blob:, http:, locales ou
 * pointant vers une IP sont refusées : elles ne doivent jamais alimenter Fabric.
 */
export function validateRemoteImageUrl(raw: string): ValidationResult<string> {
  const value = raw.trim();
  if (!value) return fail('URL vide.');
  if (value.length > EDITOR_LIMITS.maxRemoteUrlLength) {
    return fail('URL trop longue.');
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return fail('URL invalide.');
  }

  if (url.protocol !== 'https:') return fail('Seules les URL HTTPS sont autorisées.');
  if (url.username || url.password) return fail('L’URL ne doit pas contenir d’identifiants.');

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.includes(':') ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
  ) {
    return fail('Hôte non autorisé.');
  }

  return { ok: true, value: url.toString() };
}

/**
 * Source acceptée par le canvas : data URL image, ressource privée de l'API
 * projects ou URL HTTPS distante. Les chemins locaux générés par l'API sont
 * strictement bornés : aucun « .. », aucun hôte arbitraire, aucune URL signée.
 */
export function validateImageSource(raw: string): ValidationResult<string> {
  const value = raw.trim();
  if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return { ok: true, value };
  }
  // Visuels du catalogue statique d'origine CC0 (public/templates/).
  if (/^\/templates\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:svg|png|jpe?g|webp)$/.test(value)) {
    return { ok: true, value };
  }
  if (projectAssetPattern.test(value)) {
    return { ok: true, value };
  }
  return validateRemoteImageUrl(value);
}

/** Accepte uniquement les couleurs CSS sans URL ni expression. */
export function validateColor(raw: string): ValidationResult<string> {
  const value = raw.trim();
  const hex = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const rgb = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i;
  if (!hex.test(value) && !rgb.test(value)) return fail('Couleur invalide.');
  return { ok: true, value };
}

/** Valide une grandeur bornée avant application à un objet. */
export function validateBoundedNumber(
  raw: number,
  min: number,
  max: number,
  label: string
): ValidationResult<number> {
  if (!Number.isFinite(raw) || raw < min || raw > max) {
    return { ok: false, error: `${label} invalide (${min} à ${max}).` };
  }
  return { ok: true, value: raw };
}

/** Alignement de texte accepté par le moteur. */
export function validateTextAlign(raw: string): ValidationResult<TextAlignValue> {
  if (!TEXT_ALIGNMENTS.includes(raw as TextAlignValue)) {
    return { ok: false, error: 'Alignement de texte invalide.' };
  }
  return { ok: true, value: raw as TextAlignValue };
}

/**
 * Ombre sérialisée par Fabric ou fournie par l'interface. Aucune couleur
 * formulée comme une URL n'est acceptée, aucune clé inconnue n'est tolérée.
 */
export function validateShadowValue(raw: unknown): ValidationResult<ShadowValue> {
  if (!isRecord(raw)) return fail('Ombre invalide.');
  const allowedKeys = new Set(['color', 'blur', 'offsetX', 'offsetY', 'affectStroke', 'nonScaling', 'type']);
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.has(key)) return fail('Propriété d’ombre non autorisée.');
  }
  if (raw.type !== undefined && raw.type !== 'shadow') return fail('Type d’ombre invalide.');
  if (raw.affectStroke !== undefined && typeof raw.affectStroke !== 'boolean') {
    return fail('Ombre invalide.');
  }
  if (raw.nonScaling !== undefined && typeof raw.nonScaling !== 'boolean') {
    return fail('Ombre invalide.');
  }
  const color = validateColor(typeof raw.color === 'string' ? raw.color : '#000000');
  if (!color.ok) return color;
  const blur = validateBoundedNumber(Number(raw.blur ?? 0), 0, 100, 'Flou de l’ombre');
  if (!blur.ok) return blur;
  const offsetX = validateBoundedNumber(Number(raw.offsetX ?? 0), -100, 100, 'Décalage X');
  if (!offsetX.ok) return offsetX;
  const offsetY = validateBoundedNumber(Number(raw.offsetY ?? 0), -100, 100, 'Décalage Y');
  if (!offsetY.ok) return offsetY;
  return {
    ok: true,
    value: { color: color.value, blur: blur.value, offsetX: offsetX.value, offsetY: offsetY.value },
  };
}

/** Valide un texte saisi avant ajout au canvas. */
export function validateText(raw: string): ValidationResult<string> {
  const value = raw.trim();
  if (!value) return fail('Le texte ne peut pas être vide.');
  if (value.length > EDITOR_LIMITS.maxTextLength) {
    return fail('Texte trop long (500 caractères maximum).');
  }
  if (value.includes('\u0000')) return fail('Texte invalide.');
  return { ok: true, value };
}

/** Tracés SVG générés par le panneau Éléments : commandes absolues et nombres bornés. */
function validateShapePath(raw: unknown): ValidationResult<void> {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 64) return fail('Tracé invalide.');
  const commands = new Set(['M', 'L', 'C', 'Q', 'Z']);
  for (const command of raw) {
    if (!Array.isArray(command) || typeof command[0] !== 'string' || !commands.has(command[0])) {
      return fail('Commande de tracé invalide.');
    }
    if (command.length > 13) return fail('Commande de tracé trop longue.');
    for (const value of command.slice(1)) {
      if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        Math.abs(value) > EDITOR_LIMITS.maxDimension
      ) {
        return fail('Coordonnée de tracé invalide.');
      }
    }
  }
  return { ok: true, value: undefined };
}

/**
 * Valide un document Fabric sérialisé avant sauvegarde ou restauration.
 * Aucune propriété inconnue, aucune source blob:/javascript:, limites appliquées.
 */
export function validateCanvasDocument(value: unknown): ValidationResult<EditorDocument> {
  if (!isRecord(value)) return fail('Document invalide.');
  if (value.version !== EDITOR_DOCUMENT_VERSION) return fail('Version de document non prise en charge.');
  if (value.mode !== 'meme' && value.mode !== 'sticker') return fail('Mode d’éditeur invalide.');

  const dimensions = validateCanvasDimensions(Number(value.width), Number(value.height));
  if (!dimensions.ok) return fail(dimensions.error);

  if (!Array.isArray(value.objects)) return fail('Liste d’objets invalide.');
  if (value.objects.length > EDITOR_LIMITS.maxObjects) {
    return fail('Nombre d’objets dépassé (80 maximum).');
  }

  if (value.background !== null && value.background !== undefined) {
    if (typeof value.background !== 'string' || !backgroundPattern.test(value.background)) {
      return fail('Couleur de fond invalide.');
    }
  }

  let imageCount = 0;
  for (const [index, rawObject] of value.objects.entries()) {
    if (!isRecord(rawObject)) return fail(`Objet ${index + 1} invalide.`);
    if (typeof rawObject.type !== 'string' || !allowedTypes.has(rawObject.type)) {
      return fail(`Type d’objet non autorisé à la position ${index + 1}.`);
    }
    if (containsDangerousFragment(rawObject)) {
      return fail(`Contenu non autorisé dans l’objet ${index + 1}.`);
    }
    for (const key of Object.keys(rawObject)) {
      if (!allowedProperties.has(key)) {
        return fail(`Propriété « ${key} » non autorisée dans l’objet ${index + 1}.`);
      }
    }
    for (const key of ['left', 'top', 'width', 'height', 'scaleX', 'scaleY', 'angle', 'opacity']) {
      const property = rawObject[key];
      if (property !== undefined && (typeof property !== 'number' || !Number.isFinite(property))) {
        return fail(`Propriété « ${key} » invalide dans l’objet ${index + 1}.`);
      }
    }
    if (
      rawObject.editorId !== undefined &&
      (typeof rawObject.editorId !== 'string' ||
        rawObject.editorId.length > 64 ||
        !/^[A-Za-z0-9-]+$/.test(rawObject.editorId))
    ) {
      return fail(`Identifiant invalide dans l’objet ${index + 1}.`);
    }
    if (rawObject.textAlign !== undefined) {
      const align = validateTextAlign(String(rawObject.textAlign));
      if (!align.ok) return fail(`Alignement invalide dans l’objet ${index + 1}.`);
    }
    if (rawObject.stroke !== undefined && rawObject.stroke !== null) {
      const stroke = validateColor(String(rawObject.stroke));
      if (!stroke.ok) return fail(`Contour invalide dans l’objet ${index + 1}.`);
    }
    if (rawObject.strokeWidth !== undefined) {
      const width = validateBoundedNumber(Number(rawObject.strokeWidth), 0, 50, 'Épaisseur du contour');
      if (!width.ok) return fail(`Épaisseur de contour invalide dans l’objet ${index + 1}.`);
    }
    if (rawObject.shadow !== undefined && rawObject.shadow !== null) {
      const shadow = validateShadowValue(rawObject.shadow);
      if (!shadow.ok) return fail(`Ombre invalide dans l’objet ${index + 1}.`);
    }
    if (
      rawObject.globalCompositeOperation !== undefined &&
      rawObject.globalCompositeOperation !== 'source-over'
    ) {
      return fail(`Opération de composition non autorisée dans l’objet ${index + 1}.`);
    }
    // Filtres Fabric des réglages d’image : seuls les cinq réglages du panneau
    // « Modifier l’image » sont acceptés, avec des paramètres bornés.
    if (rawObject.filters !== undefined) {
      const allowedFilterTypes = new Set([
        'Brightness',
        'Contrast',
        'Saturation',
        'HueRotation',
        'Blur',
      ]);
      const allowedFilterParams: Record<string, readonly string[]> = {
        Brightness: ['brightness'],
        Contrast: ['contrast'],
        Saturation: ['saturation'],
        HueRotation: ['rotation'],
        Blur: ['blur'],
      };
      let filtersOk = Array.isArray(rawObject.filters) && rawObject.filters.length <= 5;
      if (filtersOk) {
        for (const filter of rawObject.filters as unknown[]) {
          if (!isRecord(filter) || typeof filter.type !== 'string' || !allowedFilterTypes.has(filter.type)) {
            filtersOk = false;
            break;
          }
          const allowedParams = allowedFilterParams[filter.type] ?? [];
          for (const [key, value] of Object.entries(filter)) {
            if (key === 'type') continue;
            if (!allowedParams.includes(key) || typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 4) {
              filtersOk = false;
              break;
            }
          }
          if (!filtersOk) break;
        }
      }
      if (!filtersOk) {
        return fail(`Filtre non autorisé dans l’objet ${index + 1}.`);
      }
    }
    if (rawObject.adjustments !== undefined && rawObject.adjustments !== null) {
      const allowedKeys = new Set(['brightness', 'contrast', 'saturation', 'warmth', 'blur']);
      let adjustmentsOk = isRecord(rawObject.adjustments);
      if (adjustmentsOk) {
        for (const [key, value] of Object.entries(rawObject.adjustments as Record<string, unknown>)) {
          if (
            !allowedKeys.has(key) ||
            typeof value !== 'number' ||
            !Number.isFinite(value) ||
            value < -100 ||
            value > 100
          ) {
            adjustmentsOk = false;
            break;
          }
        }
      }
      if (!adjustmentsOk) {
        return fail(`Réglages d’image invalides dans l’objet ${index + 1}.`);
      }
    }
    if (rawObject.type === 'Path') {
      const pathCheck = validateShapePath(rawObject.path);
      if (!pathCheck.ok) return fail(`Tracé invalide dans l’objet ${index + 1}.`);
    }
    const sources = validateNestedSources(rawObject, index);
    if (!sources.ok) return sources;
    if (rawObject.type === 'FabricImage' || rawObject.type === 'Image') imageCount += 1;
  }

  if (imageCount > EDITOR_LIMITS.maxImagesPerProject) {
    return fail('Nombre d’images dépassé (20 maximum).');
  }

  return {
    ok: true,
    value: {
      version: EDITOR_DOCUMENT_VERSION,
      mode: value.mode,
      width: Number(value.width),
      height: Number(value.height),
      background: typeof value.background === 'string' ? value.background : null,
      objects: value.objects,
    },
  };
}
