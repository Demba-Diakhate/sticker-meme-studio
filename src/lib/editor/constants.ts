import { messages } from '../../config/messages.fr.ts';
import type { EditorFormat, EditorMode } from '@/types/editor';

/** Version du document applicatif, distincte de la version interne de Fabric.js. */
export const EDITOR_DOCUMENT_VERSION = 1;

/** Formats génériques du moteur. Les produits meme/sticker les spécialiseront en Phase 3. */
export const EDITOR_FORMATS: Record<EditorMode, readonly EditorFormat[]> = {
  meme: [
    {
      id: 'meme-carre',
      label: messages['format.square'],
      shortLabel: messages['format.short.square'],
      width: 1080,
      height: 1080,
    },
    {
      id: 'meme-portrait',
      label: messages['format.portrait'],
      shortLabel: messages['format.short.portrait'],
      width: 1080,
      height: 1350,
    },
    {
      id: 'meme-paysage',
      label: messages['format.landscape'],
      shortLabel: messages['format.short.landscape'],
      width: 1280,
      height: 720,
    },
  ],
  sticker: [
    {
      id: 'sticker-whatsapp',
      label: messages['format.sticker'],
      shortLabel: messages['format.short.sticker'],
      width: 512,
      height: 512,
    },
  ],
};

/** Identifiants historiques encore acceptés par les URLs et les projets sauvegardés. */
export const LEGACY_FORMAT_IDS: Record<string, string> = {
  square: 'meme-carre',
  portrait: 'meme-portrait',
  landscape: 'meme-paysage',
  'sticker-512': 'sticker-whatsapp',
};

/**
 * Limites appliquées côté navigateur puis revérifiées côté serveur en Phase 4.
 * Elles bornent la mémoire utilisée par le canvas et la taille des projets JSON.
 */
export const EDITOR_LIMITS = {
  maxObjects: 80,
  maxImagesPerProject: 20,
  maxImageBytes: 8 * 1024 * 1024,
  maxImageDimension: 4096,
  minDimension: 64,
  maxDimension: 4096,
  minZoom: 0.25,
  maxZoom: 4,
  maxRemoteUrlLength: 2048,
  maxTextLength: 500,
  maxJsonLength: 8 * 1024 * 1024,
} as const;

export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/webp', 'image/jpeg'] as const;

/** Types Fabric que le moteur sait créer et restaurer. */
export const ALLOWED_OBJECT_TYPES = [
  'Rect',
  'Circle',
  'Triangle',
  'Textbox',
  'IText',
  'Text',
  'FabricImage',
  'Image',
] as const;

/**
 * Propriétés supplémentaires demandées à `toObject()` pour que le verrouillage
 * survive à une sauvegarde ou à une annulation. Fabric ne les sérialise pas par défaut.
 */
export const SERIALIZED_EXTRA_PROPERTIES = [
  'selectable',
  'evented',
  'lockMovementX',
  'lockMovementY',
  'lockScalingX',
  'lockScalingY',
  'lockRotation',
] as const;

/**
 * Propriétés sérialisées acceptées dans un document. Toute propriété hors liste
 * est rejetée : elle pourrait porter une charge utile ou une URL non vérifiée.
 */
export const ALLOWED_OBJECT_PROPERTIES = [
  'type',
  'version',
  'originX',
  'originY',
  'left',
  'top',
  'width',
  'height',
  'fill',
  'stroke',
  'strokeWidth',
  'strokeDashArray',
  'strokeLineCap',
  'strokeLineJoin',
  'strokeDashOffset',
  'strokeMiterLimit',
  'strokeUniform',
  'paintFirst',
  'fillRule',
  'globalCompositeOperation',
  'clipPath',
  'scaleX',
  'scaleY',
  'flipX',
  'flipY',
  'skewX',
  'skewY',
  'angle',
  'opacity',
  'shadow',
  'visible',
  'backgroundColor',
  'rx',
  'ry',
  'radius',
  'startAngle',
  'endAngle',
  'counterClockwise',
  'cropX',
  'cropY',
  'text',
  'fontSize',
  'fontFamily',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'textAlign',
  'underline',
  'linethrough',
  'overline',
  'textBackgroundColor',
  'charSpacing',
  'styles',
  'pathStartOffset',
  'pathSide',
  'pathAlign',
  'direction',
  'textDecorationThickness',
  'minWidth',
  'splitByGrapheme',
  'src',
  'crossOrigin',
  'path',
  'filters',
  'selectable',
  'evented',
  'lockMovementX',
  'lockMovementY',
  'lockScalingX',
  'lockScalingY',
  'lockRotation',
] as const;

export const EMOJI_CHOICES = ['😀', '😂', '🥳', '😎', '🤯', '🔥', '💥', '✨', '❤️', '👍', '🙏', '🎉'] as const;

/** Cible de partage WhatsApp : PNG carré transparent. */
export const WHATSAPP_STICKER_SIZE = 512;

export const ERASER_SIZES = [16, 32, 64, 96] as const;

export const TEXT_ALIGNMENTS = ['left', 'center', 'right'] as const;
