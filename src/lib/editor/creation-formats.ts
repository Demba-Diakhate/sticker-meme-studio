import { message, type MessageKey } from '../../config/messages.fr.ts';
import { EDITOR_LIMITS, LEGACY_FORMAT_IDS } from './constants.ts';
import type { EditorFormat, EditorMode } from '../../types/editor.ts';

/**
 * Formats proposés par les points d'entrée « Créer un design » (UI_SPEC.md §24.1).
 * Ces presets décrivent le document de travail ; ils ne modifient pas les menus
 * de format historiques de l'éditeur.
 */
export type CreationFormat = {
  id: string;
  labelKey: MessageKey;
  width: number;
  height: number;
  mode: EditorMode;
  transparent: boolean;
  /** Cible de publication documentée, lorsqu'elle diffère du document de travail. */
  exportSize?: { width: number; height: number };
};

export const CREATION_FORMATS: readonly CreationFormat[] = [
  {
    id: 'meme-carre',
    labelKey: 'creationFormat.meme-carre',
    width: 1080,
    height: 1080,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'meme-portrait',
    labelKey: 'creationFormat.meme-portrait',
    width: 1080,
    height: 1350,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'meme-paysage',
    labelKey: 'creationFormat.meme-paysage',
    width: 1280,
    height: 720,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'story',
    labelKey: 'creationFormat.story',
    width: 1080,
    height: 1920,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'sticker-whatsapp',
    labelKey: 'creationFormat.sticker-whatsapp',
    width: 512,
    height: 512,
    mode: 'sticker',
    transparent: true,
  },
  {
    id: 'sticker-telegram',
    labelKey: 'creationFormat.sticker-telegram',
    width: 512,
    height: 512,
    mode: 'sticker',
    transparent: true,
  },
  {
    id: 'emote-discord',
    labelKey: 'creationFormat.emote-discord',
    width: 512,
    height: 512,
    mode: 'sticker',
    transparent: true,
    exportSize: { width: 128, height: 128 },
  },
  {
    id: 'avatar',
    labelKey: 'creationFormat.avatar',
    width: 800,
    height: 800,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'banniere',
    labelKey: 'creationFormat.banniere',
    width: 1500,
    height: 500,
    mode: 'meme',
    transparent: false,
  },
  {
    id: 'custom',
    labelKey: 'creationFormat.custom',
    width: 0,
    height: 0,
    mode: 'meme',
    transparent: false,
  },
] as const;

/** Format d'accueil par défaut : l'historique de l'éditeur reste inchangé. */
export const DEFAULT_CREATION_FORMAT = CREATION_FORMATS[0];

export function creationFormatLabel(format: CreationFormat): string {
  return message(format.labelKey);
}

export function creationFormatDimensions(format: CreationFormat): string {
  return message('creationFormat.dimensions', {
    width: format.width,
    height: format.height,
  });
}

/** Accepte les identifiants historiques utilisés par les projets sauvegardés. */
export function findCreationFormat(raw: string | null | undefined): CreationFormat | null {
  if (!raw) return null;
  const normalized = LEGACY_FORMAT_IDS[raw] ?? raw;
  return CREATION_FORMATS.find((format) => format.id === normalized) ?? null;
}

export function parsePositiveDimension(raw: string | null | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  if (
    !Number.isSafeInteger(value) ||
    value < EDITOR_LIMITS.minCanvasDimension ||
    value > EDITOR_LIMITS.maxDimension
  ) {
    return null;
  }
  return value;
}

/**
 * Construit un preset personnalisé. Les dimensions sont vérifiées avant toute
 * mutation du canvas ; aucun format invalide n'atteint l'éditeur.
 */
export function customCreationFormat(width: number, height: number): CreationFormat | null {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < EDITOR_LIMITS.minCanvasDimension ||
    width > EDITOR_LIMITS.maxDimension ||
    height < EDITOR_LIMITS.minCanvasDimension ||
    height > EDITOR_LIMITS.maxDimension
  ) {
    return null;
  }
  return {
    id: 'custom',
    labelKey: 'creationFormat.custom',
    width,
    height,
    mode: width === height ? 'sticker' : 'meme',
    transparent: width === height,
  };
}

export function toEditorFormat(format: CreationFormat): EditorFormat {
  return {
    id: format.id,
    label: creationFormatLabel(format),
    shortLabel: creationFormatLabel(format),
    width: format.width,
    height: format.height,
  };
}
