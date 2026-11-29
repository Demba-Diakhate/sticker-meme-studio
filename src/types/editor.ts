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
  imageCount: number;
  transparent: boolean;
  eraserActive: boolean;
  eraserSize: number;
  layers: LayerInfo[];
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
  width?: number;
  height?: number;
};
