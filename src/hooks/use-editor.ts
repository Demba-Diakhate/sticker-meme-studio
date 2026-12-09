'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type {
  Canvas as FabricCanvas,
  Control as FabricControl,
  ControlRenderingStyleOverride,
  FabricObject,
} from 'fabric';
import {
  EDITOR_DOCUMENT_VERSION,
  EDITOR_FORMATS,
  EDITOR_LIMITS,
  EMOJI_CHOICES,
  SELECTION_FONT_FAMILIES,
  SERIALIZED_EXTRA_PROPERTIES,
} from '@/lib/editor/constants';
import { resolveExportMultiplier } from '@/lib/editor/export';
import { createShapePath, type ShapeKind } from '@/lib/editor/shapes';
import {
  validateBoundedNumber,
  validateCanvasDimensions,
  validateCanvasDocument,
  validateColor,
  validateImageFile,
  validateImageSource,
  validateRemoteImageUrl,
  validateShadowValue,
  validateText,
  validateTextAlign,
} from '@/lib/editor/validation';
import { useEditorUi } from '@/features/editor/ui-store.ts';
import type {
  EditorDocument,
  EditorFormat,
  EditorMode,
  EditorSnapshot,
  ExportImageOptions,
  GuideLine,
  ImageAdjustments,
  ObjectBounds,
  ShadowValue,
  StyledTextPreset,
  TextAlignValue,
} from '@/types/editor';

type FabricModule = typeof import('fabric');

/** État exposé à l'audit UI via `window.__EDITOR_TEST__` (UI_AUDIT.md §1.2). */
export type EditorTestObject = {
  id: string;
  type: string;
  left: number;
  top: number;
  width: number;
  height: number;
  index: number;
  angle: number;
  opacity: number;
  locked: boolean;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fill?: string;
  adjustments?: Record<string, number> | null;
  screenRect: { x: number; y: number; width: number; height: number };
};

export type EditorTestState = {
  ready: boolean;
  zoom: number;
  fitMode: boolean;
  textEditing: boolean;
  page: { width: number; height: number; background: string | null };
  pageRect: { x: number; y: number; width: number; height: number };
  selection: { type: string; ids: string[]; locked: boolean };
  objects: EditorTestObject[];
  history: { undo: number; redo: number };
};

const INITIAL_SNAPSHOT: EditorSnapshot = {
  ready: false,
  width: 0,
  height: 0,
  formatId: '',
  zoom: 1,
  displayScale: 1,
  objectCount: 0,
  selectedCount: 0,
  selectedType: null,
  selectedText: '',
  selectedFill: '#ffffff',
  selectedFontSize: 48,
  selectedOpacity: 1,
  selectedTextAlign: 'center',
  selectedStroke: '',
  selectedStrokeWidth: 0,
  selectedShadow: null,
  selectedLocked: false,
  selectedIndex: null,
  historyCount: 0,
  futureCount: 0,
  revision: 0,
  imageCount: 0,
  transparent: false,
  eraserActive: false,
  eraserSize: 32,
  layers: [],
  guides: [],
  selectedBounds: null,
  selectedAdjustments: null,
  selectedFontFamily: 'Arial',
  selectedFontWeight: 'normal',
  selectedFontStyle: 'normal',
  selectedUnderline: false,
  selectedLinethrough: false,
  selectedCharSpacing: 0,
  selectedLineHeight: 1.16,
  selectedAngle: 0,
  selectedFlipX: false,
  selectedFlipY: false,
  isTransforming: false,
  textEditing: false,
  error: null,
};

function objectType(object: FabricObject | undefined): string {
  if (!object) return 'Aucun';
  return object.type || object.constructor.name;
}

function isImageObject(object: FabricObject): boolean {
  return objectType(object).toLowerCase().includes('image');
}

/** Extrait une ombre Fabric sous forme de données sérialisables et validées. */
function readShadow(object: FabricObject | undefined): ShadowValue | null {
  const raw = (object as { shadow?: unknown } | undefined)?.shadow;
  if (!raw || typeof raw !== 'object') return null;
  // Fabric conserve des clés internes sur l'instance Shadow ; toObject() donne
  // la forme sérialisée que le validateur accepte (comme dans le JSON exporté).
  const serialized = (raw as { toObject?: () => unknown }).toObject;
  const record = (typeof serialized === 'function' ? serialized.call(raw) : raw) as Record<
    string,
    unknown
  >;
  if (
    typeof record.color !== 'string' ||
    typeof record.blur !== 'number' ||
    typeof record.offsetX !== 'number' ||
    typeof record.offsetY !== 'number'
  ) {
    return null;
  }
  const check = validateShadowValue(record);
  return check.ok ? check.value : null;
}

function readTextAlign(object: FabricObject | undefined): TextAlignValue {
  const raw = (object as { textAlign?: unknown } | undefined)?.textAlign;
  const check = validateTextAlign(typeof raw === 'string' ? raw : '');
  return check.ok ? check.value : 'center';
}

function objectLabel(object: FabricObject, index: number): string {
  const type = objectType(object);
  const text = (object as { text?: string }).text;
  if (typeof text === 'string' && text.trim()) return `${type} — ${text.slice(0, 24)}`;
  return `${type} ${index + 1}`;
}

/** Le curseur de gomme et la sélection multiple ne font pas partie du document. */
function isOverlayObject(object: FabricObject | undefined): boolean {
  return Boolean(
    object &&
      (objectType(object) === 'ActiveSelection' ||
        (object as { excludeFromExport?: boolean }).excludeFromExport === true)
  );
}

/**
 * Styles de sélection de la spec. Le canvas est réduit uniquement en CSS :
 * les dimensions des poignées sont compensées pour rester constantes à l'écran.
 */
function applySelectionStyle(objects: FabricObject[], scale: number): void {
  const bounded = Math.max(0.1, Math.min(8, scale));
  objects.forEach((object) => {
    object.set({
      transparentCorners: false,
      cornerStyle: 'circle',
      cornerSize: 12 / bounded,
      touchCornerSize: 40 / bounded,
      cornerColor: '#FFFFFF',
      cornerStrokeColor: '#F43F7A',
      borderColor: '#F43F7A',
      borderScaleFactor: 2 / bounded,
      padding: 0,
    });
    configureControls([object], bounded);
  });
}

function controlColors(
  object: FabricObject,
  styleOverride: ControlRenderingStyleOverride | undefined
): { fill: string; stroke: string } {
  return {
    fill: styleOverride?.cornerColor ?? object.cornerColor ?? '#FFFFFF',
    stroke: styleOverride?.cornerStrokeColor ?? object.cornerStrokeColor ?? '#F43F7A',
  };
}

/** Poignée latérale en pastille 8 × 20 (UI_SPEC.md §10.1). */
function renderPillControl(
  this: FabricControl,
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  styleOverride: ControlRenderingStyleOverride | undefined,
  object: FabricObject
): void {
  const width = this.sizeX || 8;
  const height = this.sizeY || 20;
  const { fill, stroke } = controlColors(object, styleOverride);
  ctx.save();
  ctx.translate(left, top);
  ctx.beginPath();
  const radius = Math.min(width, height) / 2;
  ctx.moveTo(-width / 2 + radius, -height / 2);
  ctx.lineTo(width / 2 - radius, -height / 2);
  ctx.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
  ctx.lineTo(width / 2, height / 2 - radius);
  ctx.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
  ctx.lineTo(-width / 2 + radius, height / 2);
  ctx.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
  ctx.lineTo(-width / 2, -height / 2 + radius);
  ctx.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

/** Poignée de rotation ronde avec icône `rotate-cw` simplifiée (UI_SPEC.md §10.1). */
function renderRotationControl(
  this: FabricControl,
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  styleOverride: ControlRenderingStyleOverride | undefined,
  object: FabricObject
): void {
  const size = this.sizeX || 28;
  const { stroke } = controlColors(object, styleOverride);
  ctx.save();
  ctx.translate(left, top);
  ctx.beginPath();
  ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(15,23,42,0.2)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, -Math.PI * 0.25, Math.PI * 1.15);
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.2, -size * 0.23);
  ctx.lineTo(size * 0.3, -size * 0.05);
  ctx.lineTo(size * 0.08, -size * 0.03);
  ctx.closePath();
  ctx.fillStyle = stroke;
  ctx.fill();
  ctx.restore();
}

type ControlObject = FabricObject & { controls?: Record<string, FabricControl> };

/** Taille des poignées compensée par l'échelle CSS du canvas. */
function configureControlSet(controls: Record<string, FabricControl>, scale: number): void {
  const bounded = Math.max(0.1, Math.min(8, scale));
  const corners = ['tl', 'tr', 'bl', 'br'] as const;
  corners.forEach((key) => {
    const control = controls[key];
    if (!control) return;
    control.sizeX = 12 / bounded;
    control.sizeY = 12 / bounded;
  });
  const sides = ['ml', 'mr', 'mt', 'mb'] as const;
  sides.forEach((key) => {
    const control = controls[key];
    if (!control) return;
    const vertical = key === 'ml' || key === 'mr';
    control.sizeX = (vertical ? 8 : 20) / bounded;
    control.sizeY = (vertical ? 20 : 8) / bounded;
    control.render = renderPillControl;
  });
  const rotation = controls.mtr;
  if (rotation) {
    rotation.sizeX = 28 / bounded;
    rotation.sizeY = 28 / bounded;
    rotation.offsetY = 32 / bounded;
    rotation.withConnection = true;
    rotation.render = renderRotationControl;
  }
}

function configureControls(objects: FabricObject[], scale: number): void {
  objects.forEach((object) => {
    const controls = (object as ControlObject).controls;
    if (controls) configureControlSet(controls, scale);
  });
}

/**
 * Poignées affichées selon le type : texte (angles + côtés horizontaux),
 * image (angles), forme (toutes), sélection multiple (angles).
 */
function applyControlVisibility(objects: FabricObject[], multiple: boolean): void {
  objects.forEach((object) => {
    if (object.selectable === false) {
      object.setControlsVisibility({
        tl: false,
        tr: false,
        bl: false,
        br: false,
        ml: false,
        mr: false,
        mt: false,
        mb: false,
        mtr: false,
      });
      return;
    }
    const type = objectType(object).toLowerCase();
    const isText = type.includes('text') || type.includes('i-text');
    const isImage = type.includes('image');
    object.setControlsVisibility({
      tl: true,
      tr: true,
      bl: true,
      br: true,
      mtr: true,
      ml: !multiple && !isImage,
      mr: !multiple && !isImage,
      mt: !multiple && !isText && !isImage,
      mb: !multiple && !isText && !isImage,
    });
  });
}

type SnapResult = { delta: number; position: number };

function nearestLine(edges: number[], targets: number[]): SnapResult {
  let best: SnapResult = { delta: 0, position: 0 };
  let smallest = Number.POSITIVE_INFINITY;
  targets.forEach((target) => {
    edges.forEach((edge) => {
      const delta = target - edge;
      if (Math.abs(delta) < smallest) {
        smallest = Math.abs(delta);
        best = { delta, position: target };
      }
    });
  });
  return best;
}

/**
 * Aimantation aux bords/centres de la page et des autres objets. Le seuil est
 * exprimé en pixels écran puis converti en pixels de document.
 */
function snapMovingObject(
  object: FabricObject,
  canvas: FabricCanvas,
  displayScale: number,
  enabled: boolean,
  touch: boolean
): GuideLine[] {
  if (!enabled) return [];
  const rect = object.getBoundingRect();
  const threshold = (touch ? 10 : 6) / Math.max(0.1, displayScale);
  const others = canvas
    .getObjects()
    .filter((candidate) => candidate !== object && !isOverlayObject(candidate) && candidate.visible !== false);
  const xTargets = [0, canvas.width / 2, canvas.width];
  const yTargets = [0, canvas.height / 2, canvas.height];
  others.forEach((candidate) => {
    const bounds = candidate.getBoundingRect();
    xTargets.push(bounds.left, bounds.left + bounds.width / 2, bounds.left + bounds.width);
    yTargets.push(bounds.top, bounds.top + bounds.height / 2, bounds.top + bounds.height);
  });

  const x = nearestLine(
    [rect.left, rect.left + rect.width / 2, rect.left + rect.width],
    xTargets
  );
  const y = nearestLine(
    [rect.top, rect.top + rect.height / 2, rect.top + rect.height],
    yTargets
  );
  const guides: GuideLine[] = [];

  if (Math.abs(x.delta) <= threshold) {
    object.set({ left: (object.left ?? 0) + x.delta });
    guides.push({ axis: 'x', position: x.position, start: 0, end: canvas.height });
  }
  if (Math.abs(y.delta) <= threshold) {
    object.set({ top: (object.top ?? 0) + y.delta });
    guides.push({ axis: 'y', position: y.position, start: 0, end: canvas.width });
  }
  return guides;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}

export type EditorApi = {
  canvasElementRef: RefObject<HTMLCanvasElement | null>;
  snapshot: EditorSnapshot;
  addText: (value?: string) => string;
  addStyledText: (preset: StyledTextPreset, edit?: boolean) => string;
  addEmoji: (emoji?: string) => void;
  addShape: (kind: ShapeKind, color?: string) => void;
  addImageFromFile: (file: File) => Promise<void>;
  addImageFromUrl: (url: string) => Promise<void>;
  addImageFromDataUrl: (dataUrl: string) => Promise<void>;
  replaceSelectedImage: (file: File) => Promise<void>;
  deleteSelected: () => void;
  duplicateSelected: () => Promise<void>;
  copySelected: () => Promise<void>;
  cutSelected: () => Promise<void>;
  pasteClipboard: () => Promise<void>;
  applyImageAdjustments: (values: ImageAdjustments) => void;
  toggleLockSelected: () => void;
  selectLayer: (index: number) => void;
  toggleLayerVisibility: (index: number) => void;
  toggleLayerLock: (index: number) => void;
  moveLayer: (index: number, direction: 'up' | 'down') => void;
  deleteLayer: (index: number) => void;
  updateSelected: (patch: {
    text?: string;
    fill?: string;
    fontSize?: number;
    opacity?: number;
    textAlign?: TextAlignValue;
    stroke?: string;
    strokeWidth?: number;
    paintFirst?: 'fill' | 'stroke';
    shadow?: ShadowValue | null;
    fontFamily?: string;
    fontWeight?: 'normal' | 'bold';
    fontStyle?: 'normal' | 'italic';
    underline?: boolean;
    linethrough?: boolean;
    charSpacing?: number;
    lineHeight?: number;
    left?: number;
    top?: number;
    width?: number;
    height?: number;
    angle?: number;
    flipX?: boolean;
    flipY?: boolean;
  }) => void;
  selectAll: () => void;
  clearSelection: () => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  selectById: (id: string) => void;
  getTestState: () => EditorTestState;
  selectNext: (direction: 'next' | 'previous') => void;
  editSelectedText: () => void;
  exitTextEditing: () => void;
  nudgeSelected: (x: number, y: number) => void;
  alignSelected: (edge: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => void;
  arrangeSelected: (direction: 'forward' | 'backward' | 'front' | 'back') => void;
  flipSelected: (axis: 'x' | 'y') => void;
  eraserActive: boolean;
  eraserSize: number;
  setEraserActive: (active: boolean) => void;
  setEraserSize: (size: number) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  setZoom: (zoom: number) => void;
  panBy: (deltaX: number, deltaY: number) => void;
  zoomAroundPoint: (zoom: number, clientX: number, clientY: number) => void;
  hitTest: (clientX: number, clientY: number) => boolean;
  fitToViewport: (available?: { width: number; height: number }) => void;
  setFormat: (format: EditorFormat) => void;
  resizeDocument: (width: number, height: number, adaptContent?: boolean) => void;
  setTransparent: (transparent: boolean) => void;
  setBackgroundColor: (color: string) => void;
  clearCanvas: () => void;
  loadDocument: (document: unknown) => Promise<void>;
  importDocument: (raw: string) => Promise<void>;
  exportDocument: () => EditorDocument | null;
  exportImage: (options: ExportImageOptions) => string | null;
};

/**
 * Unique source d'état et de commandes du canvas. Aucun composant n'importe
 * Fabric directement : les panneaux appellent seulement les commandes renvoyées.
 */
export function useEditor({ mode }: { mode: EditorMode }): EditorApi {
  const canvasElementRef = useRef<HTMLCanvasElement | null>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const fabricRef = useRef<FabricModule | null>(null);
  const undoRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const restoringRef = useRef(false);
  const revisionRef = useRef(0);
  const eraserSettingsRef = useRef({ active: false, size: 32 });
  const eraserSurfaceRef = useRef<HTMLCanvasElement | null>(null);
  const eraserTargetRef = useRef<FabricObject | null>(null);
  const eraserCursorRef = useRef<FabricObject | null>(null);
  const eraserDrawingRef = useRef(false);
  const eraserPendingRef = useRef(false);
  const eraserReleaseRef = useRef(false);
  const eraserLastPointRef = useRef<{ x: number; y: number } | null>(null);
  const eraserRefreshRef = useRef(0);
  const displayScaleRef = useRef(1);
  const objectIdsRef = useRef(new WeakMap<FabricObject, string>());
  const clipboardRef = useRef<FabricObject[]>([]);
  const objectIdCounterRef = useRef(0);
  const lastViewportRef = useRef({ width: 0, height: 0 });
  const composingRef = useRef(false);
  const [snapshot, setSnapshot] = useState<EditorSnapshot>(INITIAL_SNAPSHOT);

  const setError = useCallback((error: string | null) => {
    setSnapshot((current) => ({ ...current, error }));
  }, []);

  /**
   * Identifiant stable porté par l'objet lui-même (`editorId`, sérialisé) :
   * il survit à l'annulation, à la restauration et au regroupement.
   */
  const getObjectId = useCallback((object: FabricObject): string => {
    const record = object as unknown as Record<string, unknown>;
    const fromObject = record.editorId;
    if (typeof fromObject === 'string' && fromObject) {
      objectIdsRef.current.set(object, fromObject);
      return fromObject;
    }
    const existing = objectIdsRef.current.get(object);
    if (existing) {
      record.editorId = existing;
      return existing;
    }
    objectIdCounterRef.current += 1;
    const id = `obj-${objectIdCounterRef.current}`;
    objectIdsRef.current.set(object, id);
    record.editorId = id;
    return id;
  }, []);

  /**
   * Le document garde ses dimensions réelles (export, JSON) ; seules les
   * dimensions CSS du canvas sont réduites pour tenir dans la scène visible.
   */
  const applyDisplaySize = useCallback((scale: number) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) return;
    const bounded = Math.max(0.1, Math.min(8, scale));
    displayScaleRef.current = bounded;
    canvas.setDimensions(
      {
        width: Math.max(1, Math.round(canvas.width * bounded)),
        height: Math.max(1, Math.round(canvas.height * bounded)),
      },
      { cssOnly: true }
    );
    const objects = canvas.getObjects().filter((object) => !isOverlayObject(object));
    applySelectionStyle(objects, bounded);
    const activeObject = canvas.getActiveObject();
    if (activeObject) configureControls([activeObject], bounded);
  }, []);

  const serialize = useCallback((): EditorDocument | null => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return null;
    return {
      version: EDITOR_DOCUMENT_VERSION,
      mode,
      width: canvas.width,
      height: canvas.height,
      background: typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : null,
      objects: canvas
        .getObjects()
        .filter((object) => !isOverlayObject(object))
        .map(
          (object) =>
            object.toObject([...SERIALIZED_EXTRA_PROPERTIES]) as Record<string, unknown>
        ),
    };
  }, [mode]);

  const sync = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const objects = canvas.getObjects().filter((object) => !isOverlayObject(object));
    applySelectionStyle(objects, displayScaleRef.current);
    const active = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
    applyControlVisibility(active, active.length > 1);
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      configureControls([activeObject], displayScaleRef.current);
      if (active.length > 1) {
        activeObject.setControlsVisibility({
          tl: true,
          tr: true,
          bl: true,
          br: true,
          mtr: true,
          ml: false,
          mr: false,
          mt: false,
          mb: false,
        });
      }
    }
    const selected = active[0];
    const bounds = selected?.getBoundingRect();
    const selectedBounds: ObjectBounds | null = bounds
      ? { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height }
      : null;
    const rawAdjustments = (selected as { adjustments?: unknown } | undefined)?.adjustments;
    const selectedAdjustments: ImageAdjustments | null =
      rawAdjustments && typeof rawAdjustments === 'object' && !Array.isArray(rawAdjustments)
        ? (rawAdjustments as ImageAdjustments)
        : null;
    const format = EDITOR_FORMATS[mode].find(
      (item) => item.width === canvas.width && item.height === canvas.height
    );
    const selectedText = (selected as { text?: string } | undefined)?.text;

    setSnapshot((current) => ({
      ...current,
      ready: true,
      width: canvas.width,
      height: canvas.height,
      formatId: format?.id ?? 'custom',
      // Le zoom effectif est l'échelle CSS du canvas (Fabric reste à 100 %) :
      // un déplacement d'écran de 100 px vaut 100 / zoom pixels de document.
      zoom: displayScaleRef.current,
      displayScale: 1,
      objectCount: objects.length,
      selectedCount: active.length,
      selectedType: selected ? objectType(selected) : null,
      selectedText: typeof selectedText === 'string' ? selectedText : '',
      selectedFill: typeof selected?.fill === 'string' ? selected.fill : '#ffffff',
      selectedFontSize: Number((selected as { fontSize?: number } | undefined)?.fontSize) || 48,
      selectedOpacity: Number(selected?.opacity ?? 1),
      selectedTextAlign: readTextAlign(selected),
      selectedStroke: typeof selected?.stroke === 'string' ? selected.stroke : '',
      selectedStrokeWidth: Number(selected?.strokeWidth ?? 0),
      selectedShadow: readShadow(selected),
      selectedLocked: selected?.selectable === false,
      selectedIndex: selected ? objects.indexOf(selected) : null,
      historyCount: undoRef.current.length,
      futureCount: redoRef.current.length,
      revision: revisionRef.current,
      imageCount: objects.filter(isImageObject).length,
      transparent: !canvas.backgroundColor,
      eraserActive: eraserSettingsRef.current.active,
      eraserSize: eraserSettingsRef.current.size,
      guides: current.guides,
      selectedBounds,
      selectedAdjustments,
      selectedFontFamily:
        typeof (selected as { fontFamily?: unknown } | undefined)?.fontFamily === 'string'
          ? String((selected as { fontFamily?: unknown }).fontFamily)
          : 'Arial',
      selectedFontWeight:
        typeof (selected as { fontWeight?: unknown } | undefined)?.fontWeight === 'string'
          ? String((selected as { fontWeight?: unknown }).fontWeight)
          : 'normal',
      selectedFontStyle:
        typeof (selected as { fontStyle?: unknown } | undefined)?.fontStyle === 'string'
          ? String((selected as { fontStyle?: unknown }).fontStyle)
          : 'normal',
      selectedUnderline: Boolean((selected as { underline?: unknown } | undefined)?.underline),
      selectedLinethrough: Boolean(
        (selected as { linethrough?: unknown } | undefined)?.linethrough
      ),
      selectedCharSpacing: Number((selected as { charSpacing?: unknown } | undefined)?.charSpacing ?? 0),
      selectedLineHeight: Number((selected as { lineHeight?: unknown } | undefined)?.lineHeight ?? 1.16),
      selectedAngle: Number(selected?.angle ?? 0),
      selectedFlipX: Boolean((selected as { flipX?: unknown } | undefined)?.flipX),
      selectedFlipY: Boolean((selected as { flipY?: unknown } | undefined)?.flipY),
      isTransforming: current.isTransforming,
      textEditing: current.textEditing,
      layers: objects.map((object, index) => ({
        index,
        type: objectType(object),
        label: objectLabel(object, index),
        visible: object.visible !== false,
        locked: object.selectable === false,
      })),
    }));
  }, [mode]);

  const commit = useCallback(() => {
    if (restoringRef.current) return;
    // Chaque objet sérialisé porte son identifiant stable.
    fabricCanvasRef.current
      ?.getObjects()
      .filter((object) => !isOverlayObject(object))
      .forEach((object) => getObjectId(object));
    const document = serialize();
    if (!document) return;
    undoRef.current.push(JSON.stringify(document));
    if (undoRef.current.length > 50) undoRef.current.shift();
    redoRef.current = [];
    revisionRef.current += 1;
    sync();
  }, [getObjectId, serialize, sync]);

  /** Les références de gomme deviennent invalides dès que le canvas est reconstruit. */
  const resetEraserTarget = useCallback(() => {
    eraserTargetRef.current = null;
    eraserSurfaceRef.current = null;
    eraserDrawingRef.current = false;
    eraserPendingRef.current = false;
    eraserReleaseRef.current = false;
    eraserLastPointRef.current = null;
  }, []);

  /**
   * Aplatit les images en un seul calque (PNG transparent) pour que la gomme
   * retire réellement des pixels, sans laisser d'objet composite dans le JSON.
   */
  const prepareEraserTarget = useCallback(async () => {
    const canvas = fabricCanvasRef.current;
    const fabric = fabricRef.current;
    if (!canvas || !fabric) return false;
    const current = eraserTargetRef.current;
    if (current && canvas.getObjects().includes(current) && eraserSurfaceRef.current) return true;

    const images = canvas.getObjects().filter(isImageObject);
    if (images.length === 0) return false;
    const insertIndex = Math.min(...images.map((image) => canvas.getObjects().indexOf(image)));
    const viewport = [...canvas.viewportTransform] as [number, number, number, number, number, number];
    const background = canvas.backgroundColor;

    canvas.discardActiveObject();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.backgroundColor = '';
    let dataUrl: string;
    try {
      dataUrl = canvas.toDataURL({
        format: 'png',
        multiplier: 1,
        filter: (object) => isImageObject(object as FabricObject),
      });
    } finally {
      canvas.setViewportTransform(viewport);
      canvas.backgroundColor = background;
      canvas.requestRenderAll();
    }

    const flattened = await fabric.FabricImage.fromURL(dataUrl);
    flattened.set({
      left: 0,
      top: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      originX: 'left',
      originY: 'top',
      selectable: false,
      evented: false,
    });
    images.forEach((image) => canvas.remove(image));
    canvas.insertAt(insertIndex, flattened);

    const surface = document.createElement('canvas');
    surface.width = canvas.width;
    surface.height = canvas.height;
    const bitmap = new Image();
    await new Promise<void>((resolve, reject) => {
      bitmap.onload = () => resolve();
      bitmap.onerror = () => reject(new Error('Aplatissement impossible.'));
      bitmap.src = dataUrl;
    });
    surface.getContext('2d')?.drawImage(bitmap, 0, 0);

    eraserSurfaceRef.current = surface;
    eraserTargetRef.current = flattened;
    canvas.requestRenderAll();
    return true;
  }, []);

  /** Trace un disque (ou une suite de disques) en transparence sur le calque aplati. */
  const paintEraser = useCallback(
    (point: { x: number; y: number }, previous: { x: number; y: number } | null) => {
      const surface = eraserSurfaceRef.current;
      if (!surface) return;
      const context = surface.getContext('2d');
      if (!context) return;
      const radius = eraserSettingsRef.current.size / 2;
      const distance = previous
        ? Math.hypot(point.x - previous.x, point.y - previous.y)
        : 0;
      const steps = previous ? Math.max(1, Math.ceil(distance / Math.max(4, radius / 2))) : 0;
      context.save();
      context.globalCompositeOperation = 'destination-out';
      for (let step = 0; step <= steps; step += 1) {
        const ratio = steps === 0 ? 0 : step / steps;
        const x = previous ? previous.x + (point.x - previous.x) * ratio : point.x;
        const y = previous ? previous.y + (point.y - previous.y) * ratio : point.y;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    },
    []
  );

  const refreshEraserImage = useCallback(async () => {
    const surface = eraserSurfaceRef.current;
    const target = eraserTargetRef.current as
      | (FabricObject & { setSrc: (src: string) => Promise<void> })
      | null;
    const canvas = fabricCanvasRef.current;
    if (!surface || !target || !canvas) return;
    const source = surface.toDataURL('image/png');
    try {
      await target.setSrc(source);
      canvas.requestRenderAll();
    } catch {
      setError('Mise à jour de la gomme impossible.');
    }
  }, [setError]);

  const moveEraserCursor = useCallback(
    (point: { x: number; y: number }) => {
      const canvas = fabricCanvasRef.current;
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      if (eraserCursorRef.current) canvas.remove(eraserCursorRef.current);
      const cursor = new fabric.Circle({
        left: point.x,
        top: point.y,
        radius: eraserSettingsRef.current.size / 2,
        fill: 'transparent',
        stroke: '#ffffff',
        strokeWidth: 1,
        originX: 'center',
        originY: 'center',
        selectable: false,
        evented: false,
        excludeFromExport: true,
      });
      canvas.add(cursor);
      eraserCursorRef.current = cursor;
      canvas.requestRenderAll();
    },
    []
  );

  const removeEraserCursor = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (canvas && eraserCursorRef.current) canvas.remove(eraserCursorRef.current);
    eraserCursorRef.current = null;
  }, []);

  /** Termine un tracé, y compris quand le pointeur a été relâché pendant l'aplatissement. */
  const finalizeEraser = useCallback(async () => {
    if (!eraserDrawingRef.current && !eraserPendingRef.current) return;
    eraserDrawingRef.current = false;
    eraserPendingRef.current = false;
    eraserReleaseRef.current = false;
    eraserLastPointRef.current = null;
    await refreshEraserImage();
    removeEraserCursor();
    commit();
  }, [commit, refreshEraserImage, removeEraserCursor]);

  const restore = useCallback(
    async (json: string) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      resetEraserTarget();
      restoringRef.current = true;
      try {
        const document = JSON.parse(json) as EditorDocument;
        canvas.discardActiveObject();
        canvas.setDimensions({ width: document.width, height: document.height });
        applyDisplaySize(displayScaleRef.current);
        await canvas.loadFromJSON({
          version: fabricRef.current?.version ?? '',
          objects: document.objects,
          background: document.background ?? (mode === 'sticker' ? '' : '#ffffff'),
        });
        canvas.requestRenderAll();
      } finally {
        restoringRef.current = false;
      }
      sync();
    },
    [applyDisplaySize, mode, resetEraserTarget, sync]
  );

  useEffect(() => {
    let cancelled = false;
    const element = canvasElementRef.current;

    if (!element) return;

    (async () => {
      const fabric = await import('fabric');
      if (cancelled) return;
      fabricRef.current = fabric;

      Object.assign(fabric.FabricObject.ownDefaults, {
        transparentCorners: false,
        cornerStyle: 'circle',
        cornerColor: '#FFFFFF',
        cornerStrokeColor: '#F43F7A',
        borderColor: '#F43F7A',
        padding: 0,
      });

      const initialFormat = EDITOR_FORMATS[mode][0];
      const canvas = new fabric.Canvas(element, {
        width: initialFormat.width,
        height: initialFormat.height,
        backgroundColor: mode === 'sticker' ? '' : '#ffffff',
        preserveObjectStacking: true,
        selection: true,
      });
      fabricCanvasRef.current = canvas;

      // UI_SPEC.md §16.6 : un champ à 16 px évite le zoom automatique iOS et
      // la composition IME n'est jamais interrompue par une validation.
      const hiddenTextarea = canvas.wrapperEl?.querySelector<HTMLTextAreaElement>('textarea');
      if (hiddenTextarea) {
        hiddenTextarea.style.fontSize = '16px';
        hiddenTextarea.setAttribute('autocapitalize', 'sentences');
        hiddenTextarea.setAttribute('autocorrect', 'on');
        hiddenTextarea.setAttribute('spellcheck', 'true');
        hiddenTextarea.setAttribute('enterkeyhint', 'enter');
        hiddenTextarea.addEventListener('compositionstart', () => {
          composingRef.current = true;
        });
        hiddenTextarea.addEventListener('compositionend', () => {
          composingRef.current = false;
        });
      }

      const clearGuides = () =>
        setSnapshot((current) => (current.guides.length ? { ...current, guides: [] } : current));

      canvas.on('object:moving', (event) => {
        if (restoringRef.current || !event.target) return;
        const native = event.e as { ctrlKey?: boolean; metaKey?: boolean; pointerType?: string } | undefined;
        const guides = snapMovingObject(
          event.target as FabricObject,
          canvas,
          displayScaleRef.current,
          !native?.ctrlKey && !native?.metaKey,
          native?.pointerType === 'touch'
        );
        setSnapshot((current) => ({ ...current, guides, isTransforming: true }));
      });
      canvas.on('object:scaling', () =>
        setSnapshot((current) =>
          current.isTransforming ? current : { ...current, isTransforming: true }
        )
      );
      canvas.on('object:rotating', () =>
        setSnapshot((current) =>
          current.isTransforming ? current : { ...current, isTransforming: true }
        )
      );
      canvas.on('object:modified', () => {
        if (!restoringRef.current) commit();
        setSnapshot((current) => ({ ...current, guides: [], isTransforming: false }));
      });
      canvas.on('mouse:up', () => {
        clearGuides();
        setSnapshot((current) =>
          current.isTransforming ? { ...current, isTransforming: false } : current
        );
      });
      canvas.on('text:editing:entered', () =>
        setSnapshot((current) => (current.textEditing ? current : { ...current, textEditing: true }))
      );
      canvas.on('text:editing:exited', () =>
        setSnapshot((current) =>
          current.textEditing ? { ...current, textEditing: false } : current
        )
      );
      canvas.on('selection:created', sync);
      canvas.on('selection:updated', sync);
      canvas.on('selection:cleared', () => {
        clearGuides();
        sync();
      });

      // Alt+glisser duplique l'objet déplacé (UI_SPEC.md §10.2) : la copie
      // reste à la position d'origine, l'original suit le pointeur.
      canvas.on('mouse:down', (event) => {
        const nativeEvent = event.e as { altKey?: boolean } | undefined;
        if (!nativeEvent?.altKey) return;
        if (mode === 'sticker' && eraserSettingsRef.current.active) return;
        const target = (event as { target?: FabricObject }).target;
        if (!target || isOverlayObject(target)) return;
        void target.clone().then((copy) => {
          (copy as unknown as Record<string, unknown>).editorId = undefined;
          canvas.add(copy);
          canvas.requestRenderAll();
        });
      });

      canvas.on('mouse:down', (event) => {
        if (mode !== 'sticker' || !eraserSettingsRef.current.active) return;
        const point = canvas.getScenePoint(event.e);
        canvas.discardActiveObject();
        eraserPendingRef.current = true;
        eraserReleaseRef.current = false;
        void prepareEraserTarget()
          .then((ready) => {
            if (!ready) {
              eraserPendingRef.current = false;
              setError('Ajoutez une image avant d’utiliser la gomme.');
              return;
            }
            eraserDrawingRef.current = true;
            eraserLastPointRef.current = { x: point.x, y: point.y };
            paintEraser(point, null);
            void refreshEraserImage();
            moveEraserCursor(point);
            if (eraserReleaseRef.current) void finalizeEraser();
          })
          .catch(() => {
            eraserPendingRef.current = false;
            setError('Aplatissement de la gomme impossible.');
          });
      });

      canvas.on('mouse:move', (event) => {
        if (mode !== 'sticker' || !eraserSettingsRef.current.active) return;
        const point = canvas.getScenePoint(event.e);
        moveEraserCursor(point);
        if (!eraserDrawingRef.current) return;
        const previous = eraserLastPointRef.current;
        paintEraser(point, previous);
        eraserLastPointRef.current = { x: point.x, y: point.y };
        eraserRefreshRef.current += 1;
        if (eraserRefreshRef.current % 4 === 0) void refreshEraserImage();
      });

      canvas.on('mouse:up', () => {
        eraserReleaseRef.current = true;
        if (eraserDrawingRef.current) void finalizeEraser();
      });

      const initial = serialize();
      if (initial) undoRef.current = [JSON.stringify(initial)];
      redoRef.current = [];
      sync();
    })().catch((error: unknown) => {
      if (!cancelled) {
        setError(error instanceof Error ? error.message : 'Chargement du canvas impossible.');
      }
    });

    return () => {
      cancelled = true;
      const canvas = fabricCanvasRef.current;
      fabricCanvasRef.current = null;
      fabricRef.current = null;
      if (canvas) {
        canvas.off();
        void canvas.dispose();
      }
    };
  }, [
    commit,
    finalizeEraser,
    mode,
    moveEraserCursor,
    paintEraser,
    prepareEraserTarget,
    refreshEraserImage,
    serialize,
    setError,
    sync,
  ]);

  const requireCanvas = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) setError('Le canvas n’est pas prêt.');
    return canvas;
  }, [setError]);

  const addText = useCallback(
    (value = 'Votre texte'): string => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return '';
      const text = validateText(value);
      if (!text.ok) {
        setError(text.error);
        return '';
      }
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite d’éléments atteinte.');
        return '';
      }
      const object = new fabric.Textbox(text.value, {
        left: canvas.width / 2 - 120,
        top: canvas.height / 2 - 24,
        width: 240,
        fontSize: 48,
        fontFamily: 'Arial',
        fill: '#ffffff',
        textAlign: 'center',
        originX: 'left',
        originY: 'top',
      });
      canvas.add(object);
      canvas.setActiveObject(object);
      setError(null);
      commit();
      return getObjectId(object);
    },
    [commit, getObjectId, requireCanvas, setError]
  );

  const addStyledText = useCallback(
    (preset: StyledTextPreset, edit = true): string => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return '';
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite d’éléments atteinte.');
        return '';
      }
      const scale = canvas.width / 1080;
      const text = preset.uppercase ? 'TEXTE' : 'Texte';
      const width = Math.max(120, 240 * scale);
      const object = new fabric.Textbox(text, {
        left: (canvas.width - width) / 2,
        top: canvas.height / 2 - preset.fontSize * scale,
        width,
        fontSize: preset.fontSize * scale,
        fontFamily: preset.fontFamily,
        fontWeight: preset.fontWeight ?? 'normal',
        fontStyle: preset.fontStyle ?? 'normal',
        fill: preset.fill,
        stroke: preset.stroke ?? '',
        strokeWidth: preset.strokeWidth ?? 0,
        paintFirst: preset.stroke ? 'stroke' : undefined,
        shadow: preset.shadow
          ? new fabric.Shadow({
              color: preset.shadow.color,
              blur: preset.shadow.blur,
              offsetX: preset.shadow.offsetX,
              offsetY: preset.shadow.offsetY,
            })
          : undefined,
        angle: preset.angle ?? 0,
        charSpacing: preset.charSpacing ?? 0,
        textBackgroundColor: preset.textBackgroundColor ?? '',
        textAlign: 'center',
        originX: 'left',
        originY: 'top',
      });
      canvas.add(object);
      canvas.setActiveObject(object);
      const editable = object as unknown as {
        enterEditing?: () => void;
        selectAll?: () => void;
      };
      if (edit) {
        editable.enterEditing?.();
        editable.selectAll?.();
      }
      canvas.requestRenderAll();
      setError(null);
      commit();
      return getObjectId(object);
    },
    [commit, getObjectId, requireCanvas, setError]
  );

  const addEmoji = useCallback(
    (emoji: string = EMOJI_CHOICES[0]) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite d’éléments atteinte.');
        return;
      }
      const object = new fabric.Textbox(emoji, {
        left: canvas.width / 2 - 48,
        top: canvas.height / 2 - 48,
        width: 96,
        fontSize: 72,
        fill: '#ffffff',
        textAlign: 'center',
        originX: 'left',
        originY: 'top',
      });
      canvas.add(object);
      canvas.setActiveObject(object);
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
  );

  const addShape = useCallback(
    (kind: ShapeKind, colorValue = '#8b5cf6') => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      const color = validateColor(colorValue);
      if (!color.ok) {
        setError(color.error);
        return;
      }
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite d’éléments atteinte.');
        return;
      }
      const size = Math.round(canvas.width * 0.3);
      const left = (canvas.width - size) / 2;
      const top = (canvas.height - size) / 2;
      const common = {
        left,
        top,
        fill: color.value,
        stroke: '',
        strokeWidth: 0,
        originX: 'left' as const,
        originY: 'top' as const,
      };
      let object: FabricObject;
      if (kind === 'circle') {
        object = new fabric.Circle({ ...common, radius: size / 2, left, top });
      } else if (kind === 'triangle') {
        object = new fabric.Triangle({ ...common, width: size, height: size });
      } else if (kind === 'rect' || kind === 'rounded') {
        object = new fabric.Rect({
          ...common,
          width: size,
          height: size,
          rx: kind === 'rounded' ? size * 0.16 : 0,
          ry: kind === 'rounded' ? size * 0.16 : 0,
        });
      } else {
        const isLine = kind === 'line' || kind === 'dashed-line';
        // Les commandes sont générées par createShapePath puis validées avant sérialisation.
        object = new fabric.Path(createShapePath(kind) as never, {
          ...common,
          fill: isLine ? 'transparent' : color.value,
          stroke: isLine ? color.value : '',
          strokeWidth: isLine ? Math.max(6, size * 0.02) : 0,
          strokeDashArray: kind === 'dashed-line' ? [size * 0.12, size * 0.08] : undefined,
          scaleX: size / 100,
          scaleY: size / 100,
        });
      }
      canvas.add(object);
      canvas.setActiveObject(object);
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
  );

  const addDecodedImage = useCallback(
    async (source: string) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;

      const sourceCheck = validateImageSource(source);
      if (!sourceCheck.ok) {
        setError(sourceCheck.error);
        return;
      }
      if (
        canvas.getObjects().filter(isImageObject).length >= EDITOR_LIMITS.maxImagesPerProject
      ) {
        setError('Limite de 20 images atteinte.');
        return;
      }

      const image = await fabric.FabricImage.fromURL(sourceCheck.value, {
        crossOrigin: 'anonymous',
      });
      // Une image décodée valide est acceptée quelle que soit sa taille
      // (1×1 comprise) ; seules les bornes de sécurité s'appliquent.
      if (
        !Number.isFinite(image.width) ||
        !Number.isFinite(image.height) ||
        image.width < 1 ||
        image.height < 1 ||
        image.width > EDITOR_LIMITS.maxImageDimension ||
        image.height > EDITOR_LIMITS.maxImageDimension
      ) {
        setError('Dimensions non autorisées (1 à 4096 pixels).');
        return;
      }

      // Import réduit à 60 % maximum de la page, centré (UI_SPEC §8.4).
      const scale = Math.min(
        (canvas.width * 0.6) / image.width,
        (canvas.height * 0.6) / image.height,
        1
      );
      image.set({
        scaleX: scale,
        scaleY: scale,
        left: (canvas.width - image.width * scale) / 2,
        top: (canvas.height - image.height * scale) / 2,
        originX: 'left',
        originY: 'top',
      });
      canvas.add(image);
      canvas.setActiveObject(image);
      resetEraserTarget();
      setError(null);
      commit();
    },
    [commit, requireCanvas, resetEraserTarget, setError]
  );

  const addImageFromFile = useCallback(
    async (file: File) => {
      const check = validateImageFile(file);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      try {
        // Les données sont converties en data URL : aucun blob: n'est persisté.
        await addDecodedImage(await readFileAsDataUrl(file));
      } catch {
        setError('Image illisible.');
      }
    },
    [addDecodedImage, setError]
  );

  const addImageFromDataUrl = useCallback(
    async (dataUrl: string) => {
      try {
        await addDecodedImage(dataUrl);
      } catch {
        setError('Image importée illisible.');
      }
    },
    [addDecodedImage, setError]
  );

  const replaceSelectedImage = useCallback(
    async (file: File) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      const selected = canvas.getActiveObjects();
      const target = selected.find(isImageObject);
      if (!target) {
        setError('Sélectionnez d’abord une image.');
        return;
      }
      const check = validateImageFile(file);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      try {
        const source = validateImageSource(await readFileAsDataUrl(file));
        if (!source.ok) {
          setError(source.error);
          return;
        }
        const image = await fabric.FabricImage.fromURL(source.value, {
          crossOrigin: 'anonymous',
        });
        if (
          !Number.isFinite(image.width) ||
          !Number.isFinite(image.height) ||
          image.width < 1 ||
          image.height < 1 ||
          image.width > EDITOR_LIMITS.maxImageDimension ||
          image.height > EDITOR_LIMITS.maxImageDimension
        ) {
          setError('Dimensions non autorisées (1 à 4096 pixels).');
          return;
        }
        const center = target.getCenterPoint();
        const scale = Math.min(
          target.getScaledWidth() / image.width,
          target.getScaledHeight() / image.height
        );
        const index = canvas.getObjects().indexOf(target);
        image.set({
          originX: 'center',
          originY: 'center',
          left: center.x,
          top: center.y,
          scaleX: scale,
          scaleY: scale,
          angle: target.angle ?? 0,
          opacity: target.opacity ?? 1,
        });
        canvas.remove(target);
        canvas.insertAt(index, image);
        canvas.setActiveObject(image);
        resetEraserTarget();
        setError(null);
        commit();
      } catch {
        setError('Image illisible.');
      }
    },
    [commit, requireCanvas, resetEraserTarget, setError]
  );

  const addImageFromUrl = useCallback(
    async (url: string) => {
      const check = validateRemoteImageUrl(url);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      try {
        await addDecodedImage(check.value);
      } catch {
        setError('Image distante indisponible ou refusée par le serveur.');
      }
    },
    [addDecodedImage, setError]
  );

  const deleteSelected = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    selected.forEach((object) => canvas.remove(object));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    commit();
    // Toast « Annuler » de la coquille (UI_SPEC §13.2) : l’annulation passe
    // par l’historique existant.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('editor:deleted'));
    }
  }, [commit, requireCanvas]);

  const copySelected = useCallback(async () => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
    if (selected.length === 0) return;
    clipboardRef.current = await Promise.all(selected.map((object) => object.clone()));
  }, [requireCanvas]);

  const cutSelected = useCallback(async () => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
    if (selected.length === 0) return;
    clipboardRef.current = await Promise.all(selected.map((object) => object.clone()));
    selected.forEach((object) => canvas.remove(object));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas]);

  const pasteClipboard = useCallback(async () => {
    const canvas = requireCanvas();
    const fabric = fabricRef.current;
    if (!canvas || !fabric || clipboardRef.current.length === 0) return;
    if (canvas.getObjects().length + clipboardRef.current.length > EDITOR_LIMITS.maxObjects) {
      setError('Limite d’éléments atteinte.');
      return;
    }
    const copies = await Promise.all(clipboardRef.current.map((object) => object.clone()));
    copies.forEach((copy) => {
      (copy as unknown as Record<string, unknown>).editorId = undefined;
      copy.set({ left: (copy.left ?? 0) + 24, top: (copy.top ?? 0) + 24 });
      canvas.add(copy);
    });
    if (copies.length === 1) {
      canvas.setActiveObject(copies[0]);
    } else if (copies.length > 1) {
      canvas.setActiveObject(new fabric.ActiveSelection(copies, { canvas }));
    }
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas, setError]);

  /** Applique les réglages du panneau « Modifier l’image » aux images sélectionnées. */
  const applyImageAdjustments = useCallback(
    (values: ImageAdjustments) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      const targets = canvas
        .getActiveObjects()
        .filter((object) => !isOverlayObject(object) && isImageObject(object));
      if (targets.length === 0) return;
      const clamp = (value: number | undefined) =>
        Math.max(-100, Math.min(100, Math.round(value ?? 0)));
      const normalized: Required<ImageAdjustments> = {
        brightness: clamp(values.brightness),
        contrast: clamp(values.contrast),
        saturation: clamp(values.saturation),
        warmth: clamp(values.warmth),
        blur: clamp(values.blur),
      };
      targets.forEach((object) => {
        const filters = [
          new fabric.filters.Brightness({ brightness: normalized.brightness / 100 }),
          new fabric.filters.Contrast({ contrast: normalized.contrast / 100 }),
          new fabric.filters.Saturation({ saturation: normalized.saturation / 100 }),
          new fabric.filters.HueRotation({ rotation: normalized.warmth * 0.01 }),
          new fabric.filters.Blur({ blur: Math.max(0, normalized.blur) / 100 }),
        ];
        object.set('filters', filters);
        (object as unknown as Record<string, unknown>).adjustments = { ...normalized };
        const image = object as unknown as { applyFilters?: () => void };
        image.applyFilters?.();
        object.set('dirty', true);
      });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const duplicateSelected = useCallback(async () => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    if (canvas.getObjects().length + selected.length > EDITOR_LIMITS.maxObjects) {
      setError('Limite d’éléments atteinte.');
      return;
    }
    const copies = await Promise.all(selected.map((object) => object.clone()));
    copies.forEach((copy) => {
      // La copie reçoit un identifiant neuf, distinct de l'original.
      (copy as unknown as Record<string, unknown>).editorId = undefined;
      copy.set({ left: (copy.left ?? 0) + 24, top: (copy.top ?? 0) + 24 });
      canvas.add(copy);
    });
    if (copies.length === 1) canvas.setActiveObject(copies[0]);
    commit();
  }, [commit, requireCanvas, setError]);

  const applyLock = useCallback(
    (object: FabricObject, locked: boolean) => {
      object.set({
        selectable: !locked,
        evented: !locked,
        lockMovementX: locked,
        lockMovementY: locked,
        lockScalingX: locked,
        lockScalingY: locked,
        lockRotation: locked,
      });
    },
    []
  );

  const toggleLockSelected = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    const locked = selected.some((object) => object.selectable !== false);
    selected.forEach((object) => applyLock(object, locked));
    canvas.requestRenderAll();
    commit();
  }, [applyLock, commit, requireCanvas]);

  const selectLayer = useCallback(
    (index: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const object = canvas.getObjects()[index];
      if (!object || object.selectable === false) return;
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      sync();
    },
    [requireCanvas, sync]
  );

  const toggleLayerVisibility = useCallback(
    (index: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const object = canvas.getObjects()[index];
      if (!object) return;
      object.set({ visible: object.visible === false });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const toggleLayerLock = useCallback(
    (index: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const object = canvas.getObjects()[index];
      if (!object) return;
      applyLock(object, object.selectable !== false);
      canvas.discardActiveObject();
      canvas.requestRenderAll();
      commit();
    },
    [applyLock, commit, requireCanvas]
  );

  const moveLayer = useCallback(
    (index: number, direction: 'up' | 'down') => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const object = canvas.getObjects()[index];
      if (!object) return;
      if (direction === 'up') canvas.bringObjectForward(object);
      else canvas.sendObjectBackwards(object);
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const deleteLayer = useCallback(
    (index: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const object = canvas.getObjects()[index];
      if (!object) return;
      canvas.remove(object);
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const updateSelected = useCallback(
    (patch: {
      text?: string;
      fill?: string;
      fontSize?: number;
      opacity?: number;
      textAlign?: TextAlignValue;
      stroke?: string;
      strokeWidth?: number;
      paintFirst?: 'fill' | 'stroke';
      shadow?: ShadowValue | null;
      fontFamily?: string;
      fontWeight?: 'normal' | 'bold';
      fontStyle?: 'normal' | 'italic';
      underline?: boolean;
      linethrough?: boolean;
      charSpacing?: number;
      lineHeight?: number;
      left?: number;
      top?: number;
      width?: number;
      height?: number;
      angle?: number;
      flipX?: boolean;
      flipY?: boolean;
    }) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      const selected = canvas.getActiveObjects().filter((object) => object !== eraserCursorRef.current);
      if (selected.length === 0) return;

      if (patch.text !== undefined) {
        const text = validateText(patch.text);
        if (!text.ok) {
          setError(text.error);
          return;
        }
      }
      if (patch.fill !== undefined) {
        const color = validateColor(patch.fill);
        if (!color.ok) {
          setError(color.error);
          return;
        }
      }
      if (patch.stroke !== undefined) {
        const color = validateColor(patch.stroke);
        if (!color.ok) {
          setError(color.error);
          return;
        }
      }
      if (patch.textAlign !== undefined) {
        const align = validateTextAlign(patch.textAlign);
        if (!align.ok) {
          setError(align.error);
          return;
        }
      }
      if (patch.strokeWidth !== undefined) {
        const width = validateBoundedNumber(patch.strokeWidth, 0, 30, 'Épaisseur du contour');
        if (!width.ok) {
          setError(width.error);
          return;
        }
      }
      const numericChecks: Array<ReturnType<typeof validateBoundedNumber>> = [];
      if (patch.fontSize !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.fontSize, 6, 800, 'Taille de police'));
      }
      if (patch.charSpacing !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.charSpacing, -50, 500, 'Espacement des lettres'));
      }
      if (patch.lineHeight !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.lineHeight, 0.5, 3, 'Interligne'));
      }
      if (patch.left !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.left, -8192, 8192, 'Position X'));
      }
      if (patch.top !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.top, -8192, 8192, 'Position Y'));
      }
      if (patch.width !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.width, 1, 4096, 'Largeur'));
      }
      if (patch.height !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.height, 1, 4096, 'Hauteur'));
      }
      if (patch.angle !== undefined) {
        numericChecks.push(validateBoundedNumber(patch.angle, -180, 180, 'Rotation'));
      }
      const invalidNumber = numericChecks.find((check) => !check.ok);
      if (invalidNumber && !invalidNumber.ok) {
        setError(invalidNumber.error);
        return;
      }
      if (patch.fontFamily !== undefined && !SELECTION_FONT_FAMILIES.includes(patch.fontFamily as (typeof SELECTION_FONT_FAMILIES)[number])) {
        setError('Police non autorisée.');
        return;
      }
      let shadow: ReturnType<typeof validateShadowValue> | null = null;
      if (patch.shadow !== undefined) {
        shadow = patch.shadow === null ? null : validateShadowValue(patch.shadow);
        if (shadow && !shadow.ok) {
          setError(shadow.error);
          return;
        }
      }

      selected.forEach((object) => {
        if (patch.text !== undefined && 'text' in object) object.set('text', patch.text);
        if (patch.fill !== undefined) object.set('fill', patch.fill);
        if (patch.fontSize !== undefined && 'fontSize' in object) {
          object.set('fontSize', Math.max(6, Math.min(800, patch.fontSize)));
        }
        if (patch.opacity !== undefined) {
          object.set('opacity', Math.max(0, Math.min(1, patch.opacity)));
        }
        if (patch.textAlign !== undefined && 'textAlign' in object) {
          object.set('textAlign', patch.textAlign);
        }
        if (patch.stroke !== undefined) object.set('stroke', patch.stroke);
        if (patch.strokeWidth !== undefined) object.set('strokeWidth', patch.strokeWidth);
        if (patch.paintFirst !== undefined) object.set('paintFirst', patch.paintFirst);
        if (patch.fontFamily !== undefined && 'fontFamily' in object) {
          object.set('fontFamily', patch.fontFamily);
        }
        if (patch.fontWeight !== undefined && 'fontWeight' in object) {
          object.set('fontWeight', patch.fontWeight);
        }
        if (patch.fontStyle !== undefined && 'fontStyle' in object) {
          object.set('fontStyle', patch.fontStyle);
        }
        if (patch.underline !== undefined && 'underline' in object) {
          object.set('underline', patch.underline);
        }
        if (patch.linethrough !== undefined && 'linethrough' in object) {
          object.set('linethrough', patch.linethrough);
        }
        if (patch.charSpacing !== undefined && 'charSpacing' in object) {
          object.set('charSpacing', patch.charSpacing);
        }
        if (patch.lineHeight !== undefined && 'lineHeight' in object) {
          object.set('lineHeight', patch.lineHeight);
        }
        if (patch.left !== undefined) object.set('left', patch.left);
        if (patch.top !== undefined) object.set('top', patch.top);
        if (patch.angle !== undefined) object.set('angle', patch.angle);
        if (patch.flipX !== undefined) object.set('flipX', patch.flipX);
        if (patch.flipY !== undefined) object.set('flipY', patch.flipY);
        if (patch.width !== undefined && object.width > 0) {
          object.set('scaleX', patch.width / object.width);
        }
        if (patch.height !== undefined && object.height > 0) {
          object.set('scaleY', patch.height / object.height);
        }
        if (patch.shadow !== undefined) {
          if (patch.shadow === null || !shadow?.ok) {
            object.set('shadow', null);
          } else {
            object.set('shadow', new fabric.Shadow(shadow.value));
          }
        }
      });
      canvas.requestRenderAll();
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
  );

  const selectAll = useCallback(() => {
    const canvas = requireCanvas();
    const fabric = fabricRef.current;
    if (!canvas || !fabric) return;
    const selectable = canvas
      .getObjects()
      .filter((object) => !isOverlayObject(object) && object.selectable !== false);
    if (selectable.length === 0) return;
    const selection =
      selectable.length === 1
        ? selectable[0]
        : new fabric.ActiveSelection(selectable, { canvas });
    canvas.setActiveObject(selection);
    canvas.requestRenderAll();
    sync();
  }, [requireCanvas, sync]);

  const clearSelection = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    sync();
  }, [requireCanvas, sync]);

  const editSelectedText = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects()[0] as
      | { enterEditing?: () => void; selectAll?: () => void }
      | undefined;
    if (!selected || typeof selected.enterEditing !== 'function') return;
    selected.enterEditing();
    selected.selectAll?.();
    canvas.requestRenderAll();
    sync();
  }, [requireCanvas, sync]);

  const exitTextEditing = useCallback(() => {
    if (composingRef.current) return;
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects()[0] as
      | (FabricObject & { exitEditing?: () => void; text?: string })
      | undefined;
    if (!selected || typeof selected.exitEditing !== 'function') {
      sync();
      return;
    }
    selected.exitEditing();
    const isEmpty = typeof selected.text === 'string' && selected.text.trim().length === 0;
    if (isEmpty) {
      canvas.remove(selected);
      canvas.discardActiveObject();
      commit();
    }
    canvas.requestRenderAll();
    sync();
  }, [commit, requireCanvas, sync]);

  const selectNext = useCallback(
    (direction: 'next' | 'previous') => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const objects = canvas
        .getObjects()
        .filter((object) => !isOverlayObject(object) && object.selectable !== false);
      if (objects.length === 0) return;
      const active = canvas.getActiveObjects()[0];
      const index = active ? objects.indexOf(active) : -1;
      const next =
        direction === 'next'
          ? (index + 1) % objects.length
          : (index <= 0 ? objects.length - 1 : index - 1);
      canvas.setActiveObject(objects[next]);
      canvas.requestRenderAll();
      sync();
    },
    [requireCanvas, sync]
  );

  const nudgeSelected = useCallback(
    (x: number, y: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
      if (selected.length === 0) return;
      selected.forEach((object) => {
        object.set({
          left: (object.left ?? 0) + x,
          top: (object.top ?? 0) + y,
        });
      });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const alignSelected = useCallback(
    (edge: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
      if (selected.length === 0) return;
      selected.forEach((object) => {
        const bounds = object.getBoundingRect();
        const currentX = bounds.left + bounds.width / 2;
        const currentY = bounds.top + bounds.height / 2;
        let dx = 0;
        let dy = 0;
        if (edge === 'left') dx = -bounds.left;
        else if (edge === 'centerX') dx = canvas.width / 2 - currentX;
        else if (edge === 'right') dx = canvas.width - (bounds.left + bounds.width);
        else if (edge === 'top') dy = -bounds.top;
        else if (edge === 'centerY') dy = canvas.height / 2 - currentY;
        else dy = canvas.height - (bounds.top + bounds.height);
        object.set({ left: (object.left ?? 0) + dx, top: (object.top ?? 0) + dy });
      });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const arrangeSelected = useCallback(
    (direction: 'forward' | 'backward' | 'front' | 'back') => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
      if (selected.length === 0) return;
      [...selected].reverse().forEach((object) => {
        if (direction === 'forward') canvas.bringObjectForward(object);
        else if (direction === 'backward') canvas.sendObjectBackwards(object);
        else if (direction === 'front') canvas.bringObjectToFront(object);
        else canvas.sendObjectToBack(object);
      });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const flipSelected = useCallback(
    (axis: 'x' | 'y') => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
      if (selected.length === 0) return;
      selected.forEach((object) => {
        if (axis === 'x') object.set('flipX', !object.flipX);
        else object.set('flipY', !object.flipY);
      });
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const undo = useCallback(async () => {
    if (undoRef.current.length <= 1) return;
    const current = undoRef.current.pop();
    const previous = undoRef.current[undoRef.current.length - 1];
    if (current) redoRef.current.push(current);
    if (previous) await restore(previous);
    sync();
  }, [restore, sync]);

  const redo = useCallback(async () => {
    const next = redoRef.current.pop();
    if (!next) return;
    undoRef.current.push(next);
    await restore(next);
    sync();
  }, [restore, sync]);

  const setZoom = useCallback(
    (zoom: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const bounded = Math.max(EDITOR_LIMITS.minZoom, Math.min(EDITOR_LIMITS.maxZoom, zoom));
      // Le zoom de vue est l'échelle CSS (10 % à 800 %) ; Fabric reste à 100 %.
      canvas.setZoom(1);
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      applyDisplaySize(bounded);
      useEditorUi.getState().setZoom(bounded, true);
      canvas.requestRenderAll();
      sync();
    },
    [applyDisplaySize, requireCanvas, sync]
  );

  const panBy = useCallback(
    (deltaX: number, deltaY: number) => {
      const canvas = requireCanvas();
      if (!canvas || (deltaX === 0 && deltaY === 0)) return;
      const scale = Math.max(0.1, displayScaleRef.current);
      const viewport = [...canvas.viewportTransform] as [number, number, number, number, number, number];
      viewport[4] += deltaX / scale;
      viewport[5] += deltaY / scale;
      canvas.setViewportTransform(viewport);
      canvas.requestRenderAll();
      sync();
    },
    [requireCanvas, sync]
  );

  const zoomAroundPoint = useCallback(
    (zoom: number) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const bounded = Math.max(EDITOR_LIMITS.minZoom, Math.min(EDITOR_LIMITS.maxZoom, zoom));
      canvas.setZoom(1);
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      applyDisplaySize(bounded);
      useEditorUi.getState().setZoom(bounded, true);
      canvas.requestRenderAll();
      sync();
    },
    [applyDisplaySize, requireCanvas, sync]
  );

  const hitTest = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return false;
      const pointer = { clientX, clientY } as unknown as Parameters<typeof canvas.findTarget>[0];
      const { target } = canvas.findTarget(pointer);
      if (!target) return false;
      // Un objet sélectionné est enveloppé dans une ActiveSelection : le
      // point reste bien sur un objet tangible.
      if (objectType(target) === 'ActiveSelection') return true;
      return !isOverlayObject(target);
    },
    []
  );

  const fitToViewport = useCallback(
    (available?: { width: number; height: number }) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      if (available && available.width > 0 && available.height > 0) {
        lastViewportRef.current = available;
      }
      const viewport = lastViewportRef.current;
      if (viewport.width <= 0 || viewport.height <= 0 || canvas.width <= 0 || canvas.height <= 0) {
        return;
      }
      const scale = Math.min(1, viewport.width / canvas.width, viewport.height / canvas.height);
      applyDisplaySize(scale);
      useEditorUi.getState().setFitMode(true);
      useEditorUi.getState().setZoom(scale, false);
      sync();
    },
    [applyDisplaySize, sync]
  );

  const setFormat = useCallback(
    (format: EditorFormat) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      canvas.setDimensions({ width: format.width, height: format.height });
      applyDisplaySize(displayScaleRef.current);
      resetEraserTarget();
      canvas.requestRenderAll();
      setError(null);
      commit();
    },
    [applyDisplaySize, commit, requireCanvas, resetEraserTarget, setError]
  );

  const resizeDocument = useCallback(
    (width: number, height: number, adaptContent = true) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const dimensions = validateCanvasDimensions(width, height);
      if (!dimensions.ok) {
        setError(dimensions.error);
        return;
      }
      const ratio = Math.min(width / canvas.width, height / canvas.height);
      if (adaptContent) {
        canvas.getObjects().forEach((object) => {
          const center = object.getCenterPoint();
          object.set({
            scaleX: (object.scaleX ?? 1) * ratio,
            scaleY: (object.scaleY ?? 1) * ratio,
            originX: 'center',
            originY: 'center',
            left: width / 2 + (center.x - canvas.width / 2) * ratio,
            top: height / 2 + (center.y - canvas.height / 2) * ratio,
          });
          object.setCoords();
        });
      }
      canvas.setDimensions({ width, height });
      applyDisplaySize(displayScaleRef.current);
      resetEraserTarget();
      canvas.requestRenderAll();
      setError(null);
      commit();
    },
    [applyDisplaySize, commit, requireCanvas, resetEraserTarget, setError]
  );

  const setTransparent = useCallback(
    (transparent: boolean) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      canvas.backgroundColor = transparent ? '' : '#ffffff';
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const setBackgroundColor = useCallback(
    (colorValue: string) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      if (colorValue === '') {
        canvas.backgroundColor = '';
      } else {
        const color = validateColor(colorValue);
        if (!color.ok) {
          setError(color.error);
          return;
        }
        canvas.backgroundColor = color.value;
      }
      canvas.requestRenderAll();
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
  );

  const clearCanvas = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.clear();
    canvas.backgroundColor = mode === 'sticker' ? '' : '#ffffff';
    resetEraserTarget();
    canvas.requestRenderAll();
    commit();
  }, [commit, mode, requireCanvas, resetEraserTarget]);

  const setEraserActive = useCallback(
    (active: boolean) => {
      if (mode !== 'sticker') return;
      if (!active) {
        eraserDrawingRef.current = false;
        eraserPendingRef.current = false;
        eraserReleaseRef.current = false;
        eraserLastPointRef.current = null;
        removeEraserCursor();
      }
      eraserSettingsRef.current.active = active;
      const canvas = fabricCanvasRef.current;
      if (canvas) {
        canvas.selection = !active;
        canvas.defaultCursor = active ? 'crosshair' : 'default';
        canvas.requestRenderAll();
      }
      setSnapshot((current) => ({ ...current, eraserActive: active }));
    },
    [mode, removeEraserCursor]
  );

  const setEraserSize = useCallback((size: number) => {
    const bounded = validateBoundedNumber(size, 8, 128, 'Taille de la gomme');
    if (!bounded.ok) {
      setError(bounded.error);
      return;
    }
    eraserSettingsRef.current.size = bounded.value;
    setSnapshot((current) => ({ ...current, eraserSize: bounded.value }));
  }, [setError]);

  const loadDocument = useCallback(
    async (document: unknown) => {
      const validation = validateCanvasDocument(document);
      if (!validation.ok) {
        setError(validation.error);
        return;
      }
      await restore(JSON.stringify(validation.value));
      setError(null);
      commit();
    },
    [commit, restore, setError]
  );

  const importDocument = useCallback(
    async (raw: string) => {
      if (raw.length > EDITOR_LIMITS.maxJsonLength) {
        setError('Fichier JSON trop volumineux.');
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        setError('Fichier JSON illisible.');
        return;
      }
      await loadDocument(parsed);
    },
    [loadDocument, setError]
  );

  const exportDocument = useCallback((): EditorDocument | null => {
    const document = serialize();
    if (!document) return null;
    const validation = validateCanvasDocument(document);
    if (!validation.ok) {
      setError(validation.error);
      return null;
    }
    setError(null);
    return validation.value;
  }, [serialize, setError]);

  const exportImage = useCallback(
    (options: ExportImageOptions): string | null => {
      const canvas = requireCanvas();
      if (!canvas) return null;
      const resolution = resolveExportMultiplier({
        multiplier: options.multiplier,
        width: options.width,
        height: options.height,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
      });
      if (!resolution.ok) {
        setError(resolution.error);
        return null;
      }
      const previous = canvas.backgroundColor;
      if (options.transparent) canvas.backgroundColor = '';
      try {
        return canvas.toDataURL({
          format: options.format,
          multiplier: resolution.value,
          quality: Math.max(0.1, Math.min(1, options.quality ?? 0.92)),
        });
      } finally {
        canvas.backgroundColor = previous;
        canvas.requestRenderAll();
      }
    },
    [requireCanvas, setError]
  );

  const groupSelected = useCallback(() => {
    const canvas = requireCanvas();
    const fabric = fabricRef.current;
    if (!canvas || !fabric) return;
    const selected = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
    if (selected.length < 2) return;
    const firstIndex = Math.min(...selected.map((object) => canvas.getObjects().indexOf(object)));
    selected.forEach((object) => canvas.remove(object));
    const group = new fabric.Group(selected);
    canvas.insertAt(firstIndex, group);
    canvas.setActiveObject(group);
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas]);

  const ungroupSelected = useCallback(() => {
    const canvas = requireCanvas();
    const fabric = fabricRef.current;
    if (!canvas || !fabric) return;
    const active = canvas.getActiveObject();
    if (!active || objectType(active).toLowerCase() !== 'group') return;
    const group = active as FabricObject & {
      toActiveSelection?: () => FabricObject | undefined;
      getObjects?: () => FabricObject[];
    };
    if (typeof group.toActiveSelection === 'function') {
      const selection = group.toActiveSelection();
      if (selection) canvas.setActiveObject(selection);
    } else {
      const children = group.getObjects ? [...group.getObjects()] : [];
      canvas.remove(group);
      children.forEach((child) => canvas.add(child));
      if (children.length > 1) {
        canvas.setActiveObject(new fabric.ActiveSelection(children, { canvas }));
      } else if (children.length === 1) {
        canvas.setActiveObject(children[0]);
      }
    }
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas]);

  const selectById = useCallback(
    (id: string) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      const target = canvas
        .getObjects()
        .find((object) => !isOverlayObject(object) && getObjectId(object) === id);
      if (!target || target.selectable === false) return;
      canvas.setActiveObject(target);
      canvas.requestRenderAll();
      sync();
    },
    [getObjectId, sync]
  );

  const getTestState = (): EditorTestState => {
    const canvas = fabricCanvasRef.current;
    const zoom = displayScaleRef.current;
    if (!canvas) {
      return {
        ready: false,
        zoom,
        fitMode: useEditorUi.getState().fitMode,
        textEditing: snapshot.textEditing,
        page: { width: snapshot.width, height: snapshot.height, background: null },
        pageRect: { x: 0, y: 0, width: 0, height: 0 },
        selection: { type: 'none', ids: [], locked: snapshot.selectedLocked },
        objects: [],
        history: { undo: undoRef.current.length, redo: redoRef.current.length },
      };
    }
    const scale = Math.max(0.1, zoom);
    const canvasRect = canvas.upperCanvasEl?.getBoundingClientRect();
    const viewport = canvas.viewportTransform as unknown as number[];
    const panX = (viewport?.[4] ?? 0) * scale;
    const panY = (viewport?.[5] ?? 0) * scale;
    const mapType = (object: FabricObject): string => {
      const raw = objectType(object).toLowerCase();
      if (raw.includes('text')) return 'text';
      if (raw.includes('image')) return 'image';
      if (raw.includes('group')) return 'group';
      return 'shape';
    };
    const objects = canvas
      .getObjects()
      .filter((object) => !isOverlayObject(object))
      .map((object, index): EditorTestObject => {
        let bounds = { left: object.left ?? 0, top: object.top ?? 0, width: 0, height: 0 };
        try {
          bounds = object.getBoundingRect();
        } catch {
          /* dimensions brutes conservées */
        }
        const scaledWidth =
          typeof object.getScaledWidth === 'function' ? object.getScaledWidth() : bounds.width;
        const scaledHeight =
          typeof object.getScaledHeight === 'function' ? object.getScaledHeight() : bounds.height;
        const rectBase = canvasRect ?? { left: 0, top: 0 };
        const entry: EditorTestObject = {
          id: getObjectId(object),
          type: mapType(object),
          left: object.left ?? 0,
          top: object.top ?? 0,
          width: scaledWidth,
          height: scaledHeight,
          index,
          angle: Number(object.angle ?? 0),
          opacity: Number(object.opacity ?? 1),
          locked: object.selectable === false,
          screenRect: {
            x: rectBase.left + bounds.left * scale + panX,
            y: rectBase.top + bounds.top * scale + panY,
            width: bounds.width * scale,
            height: bounds.height * scale,
          },
        };
        const text = (object as { text?: unknown }).text;
        if (typeof text === 'string') entry.text = text;
        const fontFamily = (object as { fontFamily?: unknown }).fontFamily;
        if (typeof fontFamily === 'string') entry.fontFamily = fontFamily;
        const fontSize = (object as { fontSize?: unknown }).fontSize;
        if (typeof fontSize === 'number') entry.fontSize = fontSize;
        if (typeof object.fill === 'string') entry.fill = object.fill;
        const rawAdjustments = (object as { adjustments?: unknown }).adjustments;
        entry.adjustments =
          rawAdjustments && typeof rawAdjustments === 'object' && !Array.isArray(rawAdjustments)
            ? { ...(rawAdjustments as Record<string, number>) }
            : null;
        return entry;
      });
    const activeObjects = canvas.getActiveObjects().filter((object) => !isOverlayObject(object));
    const activeObject = canvas.getActiveObject();
    let selectionType = 'none';
    let selectionIds: string[] = [];
    let selectionLocked = false;
    if (activeObject && objectType(activeObject).toLowerCase() === 'group') {
      selectionType = 'group';
      selectionIds = [getObjectId(activeObject)];
      selectionLocked = activeObject.selectable === false;
    } else if (activeObjects.length > 1 || activeObject?.type === 'ActiveSelection') {
      selectionType = 'multi';
      selectionIds = activeObjects.map((object) => getObjectId(object));
      selectionLocked = activeObjects.some((object) => object.selectable === false);
    } else if (activeObjects.length === 1) {
      selectionType = mapType(activeObjects[0]);
      selectionIds = [getObjectId(activeObjects[0])];
      selectionLocked = activeObjects[0].selectable === false;
    }
    const background =
      typeof canvas.backgroundColor === 'string' && canvas.backgroundColor
        ? canvas.backgroundColor
        : null;
    return {
      ready: snapshot.ready,
      zoom,
      fitMode: useEditorUi.getState().fitMode,
      textEditing: snapshot.textEditing,
      page: { width: canvas.width, height: canvas.height, background },
      pageRect: canvasRect
        ? {
            x: canvasRect.left + panX,
            y: canvasRect.top + panY,
            width: canvas.width * scale,
            height: canvas.height * scale,
          }
        : { x: 0, y: 0, width: 0, height: 0 },
      selection: { type: selectionType, ids: selectionIds, locked: selectionLocked },
      objects,
      history: { undo: undoRef.current.length, redo: redoRef.current.length },
    };
  };

  return {
    canvasElementRef,
    snapshot,
    addText,
    addStyledText,
    addEmoji,
    addShape,
    addImageFromFile,
    addImageFromUrl,
    addImageFromDataUrl,
    replaceSelectedImage,
    deleteSelected,
    duplicateSelected,
    copySelected,
    cutSelected,
    pasteClipboard,
    applyImageAdjustments,
    toggleLockSelected,
    selectLayer,
    toggleLayerVisibility,
    toggleLayerLock,
    moveLayer,
    deleteLayer,
    updateSelected,
    selectAll,
    clearSelection,
    groupSelected,
    ungroupSelected,
    selectById,
    getTestState,
    selectNext,
    editSelectedText,
    exitTextEditing,
    nudgeSelected,
    alignSelected,
    arrangeSelected,
    flipSelected,
    eraserActive: snapshot.eraserActive,
    eraserSize: snapshot.eraserSize,
    setEraserActive,
    setEraserSize,
    undo,
    redo,
    setZoom,
    panBy,
    zoomAroundPoint,
    hitTest,
    fitToViewport,
    setFormat,
    resizeDocument,
    setTransparent,
    setBackgroundColor,
    clearCanvas,
    loadDocument,
    importDocument,
    exportDocument,
    exportImage,
  };
}
