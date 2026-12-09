import { messages } from '../../config/messages.fr.ts';
import type {
  DefaultTextStyle,
  EditorFormat,
  EditorMode,
  StyledTextPreset,
} from '@/types/editor';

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
  minCanvasDimension: 50,
  maxDimension: 4096,
  minZoom: 0.1,
  maxZoom: 8,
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
  'Path',
  'Group',
] as const;

/**
 * Propriétés supplémentaires demandées à `toObject()` pour que le verrouillage
 * survive à une sauvegarde ou à une annulation. Fabric ne les sérialise pas par défaut.
 */
export const SERIALIZED_EXTRA_PROPERTIES = [
  'editorId',
  'adjustments',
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
  'objects',
  'editorId',
  'adjustments',
] as const;

export const EMOJI_CHOICES = ['😀', '😂', '🥳', '😎', '🤯', '🔥', '💥', '✨', '❤️', '👍', '🙏', '🎉'] as const;

export const EMOJI_SECTIONS: ReadonlyArray<{
  id: 'emotions' | 'animals' | 'reactions';
  label: string;
  emojis: readonly string[];
}> = [
  {
    id: 'emotions',
    label: messages['shape.emotions'],
    emojis: ['😀', '😂', '🥳', '😎', '🤯', '😍', '😭', '😡', '🤔', '🥰'],
  },
  {
    id: 'animals',
    label: messages['shape.animals'],
    emojis: ['🐶', '🐱', '🦊', '🐼', '🐸', '🦄', '🐝', '🦋', '🐙', '🐻'],
  },
  {
    id: 'reactions',
    label: messages['shape.reactions'],
    emojis: ['🔥', '💥', '✨', '❤️', '👍', '🙏', '🎉', '👏', '💯', '😱'],
  },
];

export const DEFAULT_TEXT_STYLES: readonly DefaultTextStyle[] = [
  {
    id: 'title',
    label: messages['text.style.title'],
    fontFamily: 'Arial',
    fontSize: 64,
    fontWeight: 'bold',
  },
  {
    id: 'subtitle',
    label: messages['text.style.subtitle'],
    fontFamily: 'Arial',
    fontSize: 36,
    fontWeight: 'bold',
  },
  {
    id: 'body',
    label: messages['text.style.body'],
    fontFamily: 'Arial',
    fontSize: 20,
    fontWeight: 'normal',
  },
];

/**
 * Styles de meme de la spec. Les polices propriétaires citées dans le document
 * sont remplacées par des familles système réellement disponibles (voir DECISIONS.md).
 */
export const MEME_TEXT_STYLES: readonly StyledTextPreset[] = [
  {
    id: 'classic',
    label: messages['text.style.classic'],
    fontFamily: 'Anton',
    fontSize: 96,
    fill: '#FFFFFF',
    stroke: '#000000',
    strokeWidth: 8,
    uppercase: true,
  },
  {
    id: 'yellow',
    label: messages['text.style.yellow'],
    fontFamily: 'Impact',
    fontSize: 96,
    fill: '#FFD400',
    stroke: '#000000',
    strokeWidth: 8,
    uppercase: true,
  },
  {
    id: 'panel',
    label: messages['text.style.panel'],
    fontFamily: 'Arial',
    fontSize: 56,
    fontWeight: 'bold',
    fill: '#111111',
    textBackgroundColor: '#FFFFFF',
  },
  {
    id: 'comics',
    label: messages['text.style.comics'],
    fontFamily: 'Impact',
    fontSize: 88,
    fill: '#FFE600',
    stroke: '#1A1A1A',
    strokeWidth: 6,
    shadow: { color: '#1A1A1A', blur: 0, offsetX: 6, offsetY: 6 },
  },
  {
    id: 'neon',
    label: messages['text.style.neon'],
    fontFamily: 'Arial',
    fontSize: 80,
    fontWeight: 'bold',
    fill: '#FFFFFF',
    stroke: '#FF2BD6',
    strokeWidth: 2,
    shadow: { color: '#FF2BD6', blur: 18, offsetX: 0, offsetY: 0 },
  },
  {
    id: 'retro',
    label: messages['text.style.retro'],
    fontFamily: 'Impact',
    fontSize: 88,
    fill: '#FF6B35',
    stroke: '#FFFFFF',
    strokeWidth: 5,
    shadow: { color: '#1B1B3A', blur: 0, offsetX: 5, offsetY: 5 },
  },
  {
    id: 'graffiti',
    label: messages['text.style.graffiti'],
    fontFamily: 'Impact',
    fontSize: 80,
    fill: '#7CFF6B',
    stroke: '#1A1A1A',
    strokeWidth: 4,
    angle: -4,
  },
  {
    id: 'sticker',
    label: messages['text.style.sticker'],
    fontFamily: 'Arial',
    fontSize: 80,
    fontWeight: 'bold',
    fill: '#1A1A1A',
    stroke: '#FFFFFF',
    strokeWidth: 14,
    shadow: { color: 'rgba(0,0,0,.25)', blur: 8, offsetX: 0, offsetY: 4 },
  },
  {
    id: 'handwritten',
    label: messages['text.style.handwritten'],
    fontFamily: 'Comic Sans MS',
    fontSize: 88,
    fontWeight: 'bold',
    fill: '#111111',
  },
  {
    id: 'elegant',
    label: messages['text.style.elegant'],
    fontFamily: 'Georgia',
    fontSize: 72,
    fontWeight: 'bold',
    fontStyle: 'italic',
    fill: '#111111',
  },
  {
    id: 'minimal',
    label: messages['text.style.minimal'],
    fontFamily: 'Arial',
    fontSize: 40,
    fill: '#111111',
    charSpacing: 20,
    uppercase: true,
  },
  {
    id: 'bubble',
    label: messages['text.style.bubble'],
    fontFamily: 'Arial',
    fontSize: 48,
    fontWeight: 'bold',
    fill: '#FFFFFF',
    textBackgroundColor: '#F43F7A',
  },
];

/** Paliers de taille de police de la barre contextuelle (UI_SPEC.md §11.2). */
export const FONT_SIZE_STEPS = [
  6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 112, 128, 144,
  176, 224, 288, 400, 560, 800,
] as const;

/**
 * Familles proposées dans le sélecteur de police (UI_SPEC.md §12.2).
 * Les noms sont ceux de la spécification ; à défaut de police embarquée,
 * le navigateur retombe sur une police locale du même style.
 */
export const SELECTION_FONT_FAMILIES = [
  'Anton',
  'Bebas Neue',
  'Oswald',
  'Bangers',
  'Luckiest Guy',
  'Permanent Marker',
  'Pacifico',
  'Lobster',
  'Inter',
  'Poppins',
  'Montserrat',
  'Roboto Condensed',
  'Nunito',
  'Caveat',
  'Patrick Hand',
  'Shadows Into Light',
  'Playfair Display',
  'DM Serif Display',
  'Space Mono',
] as const;

/** Palette exacte de la spec, lignées dans l'ordre (UI_SPEC.md §12.1). */
export const COLOR_PALETTE_ROWS = [
  ['#FFFFFF', '#F4F5F7', '#C9CED8', '#9AA1B0', '#6B7385', '#343A4D', '#14172A', '#000000'],
  ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#007AFF', '#5856D6', '#FF2D92'],
  ['#FFD3D0', '#FFE5C2', '#FFF3B8', '#CFF3D8', '#BDF2EE', '#BFDDFF', '#D5D4F7', '#FFC2DE'],
  ['#B3261E', '#B25E00', '#8F7600', '#1E7B3A', '#00756F', '#0050B3', '#3B3A99', '#A8185F'],
  ['#FF8A80', '#FFB74D', '#FFE066', '#81C995', '#5DD6CF', '#6CB2FF', '#A5A3F0', '#FF85BC'],
  ['#FFF0F5', '#FFB3CE', '#FF5C93', '#F43F7A', '#D92B66', '#B01F52', '#FFD400', '#7CFF6B'],
] as const;

export const DEFAULT_COLOR_PALETTE: readonly string[] = COLOR_PALETTE_ROWS.flat();

/** Cible de partage WhatsApp : PNG carré transparent. */
export const WHATSAPP_STICKER_SIZE = 512;

export const ERASER_SIZES = [16, 32, 64, 96] as const;

export const TEXT_ALIGNMENTS = ['left', 'center', 'right'] as const;
