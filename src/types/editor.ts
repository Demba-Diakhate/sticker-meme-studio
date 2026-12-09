export type EditorMode = 'meme' | 'sticker';

export type TextAlignValue = 'left' | 'center' | 'right';

export type ShadowValue = {
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
};

export type EditorFormat = {
  id: string;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
};

export type LayerInfo = {
  index: number;
  type: string;
  label: string;
  visible: boolean;
  locked: boolean;
};

/** Ligne d'aimantation affichée pendant un déplacement (UI_SPEC.md §10.3). */
export type GuideLine = {
  axis: 'x' | 'y';
  position: number;
  start: number;
  end: number;
};

export type ObjectBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/** Réglages d’image du panneau « Modifier l’image » (valeurs −100 à 100). */
export type ImageAdjustments = {
  brightness?: number;
  contrast?: number;
  saturation?: number;
  warmth?: number;
  blur?: number;
};

export type EditorSnapshot = {
  ready: boolean;
  width: number;
  height: number;
  formatId: string;
  zoom: number;
  displayScale: number;
  objectCount: number;
  selectedCount: number;
  selectedType: string | null;
  selectedText: string;
  selectedFill: string;
  selectedFontSize: number;
  selectedOpacity: number;
  selectedTextAlign: TextAlignValue;
  selectedStroke: string;
  selectedStrokeWidth: number;
  selectedShadow: ShadowValue | null;
  selectedLocked: boolean;
  selectedIndex: number | null;
  historyCount: number;
  futureCount: number;
  /** Incrémenté à chaque action validée : sert de signal de sauvegarde automatique. */
  revision: number;
  imageCount: number;
  transparent: boolean;
  eraserActive: boolean;
  eraserSize: number;
  layers: LayerInfo[];
  guides: GuideLine[];
  selectedBounds: ObjectBounds | null;
  selectedAdjustments: ImageAdjustments | null;
  selectedFontFamily: string;
  selectedFontWeight: string;
  selectedFontStyle: string;
  selectedUnderline: boolean;
  selectedLinethrough: boolean;
  selectedCharSpacing: number;
  selectedLineHeight: number;
  selectedAngle: number;
  selectedFlipX: boolean;
  selectedFlipY: boolean;
  isTransforming: boolean;
  textEditing: boolean;
  error: string | null;
};

export type EditorDocument = {
  version: number;
  mode: EditorMode;
  width: number;
  height: number;
  background: string | null;
  objects: Array<Record<string, unknown>>;
};

export type ExportImageOptions = {
  format: 'png' | 'jpeg' | 'webp';
  multiplier: number;
  transparent: boolean;
  quality?: number;
  width?: number;
  height?: number;
};

/** Style de texte prédéfini, appliqué à partir du panneau Texte (UI_SPEC.md §8.3). */
export type StyledTextPreset = {
  id: string;
  label: string;
  fontFamily: string;
  fontSize: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  shadow?: ShadowValue | null;
  angle?: number;
  charSpacing?: number;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textBackgroundColor?: string;
  uppercase?: boolean;
};

/** Style de titre, sous-titre et corps (UI_SPEC.md §8.3). */
export type DefaultTextStyle = {
  id: 'title' | 'subtitle' | 'body';
  label: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
};
