'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Canvas as FabricCanvas, FabricObject } from 'fabric';
import {
  EDITOR_DOCUMENT_VERSION,
  EDITOR_FORMATS,
  EDITOR_LIMITS,
  EMOJI_CHOICES,
  SERIALIZED_EXTRA_PROPERTIES,
} from '@/lib/editor/constants';
import { resolveExportMultiplier } from '@/lib/editor/export';
import {
  validateBoundedNumber,
  validateCanvasDocument,
  validateColor,
  validateDimensions,
  validateImageFile,
  validateImageSource,
  validateRemoteImageUrl,
  validateShadowValue,
  validateText,
  validateTextAlign,
} from '@/lib/editor/validation';
import type {
  EditorDocument,
  EditorFormat,
  EditorMode,
  EditorSnapshot,
  ExportImageOptions,
  ShadowValue,
  TextAlignValue,
} from '@/types/editor';

type FabricModule = typeof import('fabric');
type ShapeKind = 'rect' | 'circle' | 'triangle';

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
  imageCount: 0,
  transparent: false,
  eraserActive: false,
  eraserSize: 32,
  layers: [],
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
  addText: (value?: string) => void;
  addEmoji: (emoji?: string) => void;
  addShape: (kind: ShapeKind, color?: string) => void;
  addImageFromFile: (file: File) => Promise<void>;
  addImageFromUrl: (url: string) => Promise<void>;
  deleteSelected: () => void;
  duplicateSelected: () => Promise<void>;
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
    shadow?: ShadowValue | null;
  }) => void;
  eraserActive: boolean;
  eraserSize: number;
  setEraserActive: (active: boolean) => void;
  setEraserSize: (size: number) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  setZoom: (zoom: number) => void;
  fitToViewport: (available?: { width: number; height: number }) => void;
  setFormat: (format: EditorFormat) => void;
  setTransparent: (transparent: boolean) => void;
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
  const lastViewportRef = useRef({ width: 0, height: 0 });
  const [snapshot, setSnapshot] = useState<EditorSnapshot>(INITIAL_SNAPSHOT);

  const setError = useCallback((error: string | null) => {
    setSnapshot((current) => ({ ...current, error }));
  }, []);

  /**
   * Le document garde ses dimensions réelles (export, JSON) ; seules les
   * dimensions CSS du canvas sont réduites pour tenir dans la scène visible.
   */
  const applyDisplaySize = useCallback((scale: number) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) return;
    const bounded = Math.max(0.1, Math.min(1, scale));
    displayScaleRef.current = bounded;
    canvas.setDimensions(
      {
        width: Math.max(1, Math.round(canvas.width * bounded)),
        height: Math.max(1, Math.round(canvas.height * bounded)),
      },
      { cssOnly: true }
    );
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
      objects: (canvas.toObject([...SERIALIZED_EXTRA_PROPERTIES]).objects ?? []) as Array<
        Record<string, unknown>
      >,
    };
  }, [mode]);

  const sync = useCallback(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const objects = canvas.getObjects().filter((object) => object !== eraserCursorRef.current);
    const active = canvas.getActiveObjects().filter((object) => object !== eraserCursorRef.current);
    const selected = active[0];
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
      zoom: canvas.getZoom(),
      displayScale: displayScaleRef.current,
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
      imageCount: objects.filter(isImageObject).length,
      transparent: !canvas.backgroundColor,
      eraserActive: eraserSettingsRef.current.active,
      eraserSize: eraserSettingsRef.current.size,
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
    const document = serialize();
    if (!document) return;
    undoRef.current.push(JSON.stringify(document));
    if (undoRef.current.length > 50) undoRef.current.shift();
    redoRef.current = [];
    sync();
  }, [serialize, sync]);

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
          background: document.background ?? '',
        });
        canvas.requestRenderAll();
      } finally {
        restoringRef.current = false;
      }
      sync();
    },
    [applyDisplaySize, resetEraserTarget, sync]
  );

  useEffect(() => {
    let cancelled = false;
    const element = canvasElementRef.current;

    if (!element) return;

    (async () => {
      const fabric = await import('fabric');
      if (cancelled) return;
      fabricRef.current = fabric;

      const initialFormat = EDITOR_FORMATS[mode][0];
      const canvas = new fabric.Canvas(element, {
        width: initialFormat.width,
        height: initialFormat.height,
        backgroundColor: mode === 'sticker' ? '' : '#0f172a',
        preserveObjectStacking: true,
        selection: true,
      });
      fabricCanvasRef.current = canvas;

      canvas.on('object:modified', () => {
        if (!restoringRef.current) commit();
      });
      canvas.on('selection:created', sync);
      canvas.on('selection:updated', sync);
      canvas.on('selection:cleared', sync);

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
    (value = 'Votre texte') => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      const text = validateText(value);
      if (!text.ok) {
        setError(text.error);
        return;
      }
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite de 80 éléments atteinte.');
        return;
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
    },
    [commit, requireCanvas, setError]
  );

  const addEmoji = useCallback(
    (emoji: string = EMOJI_CHOICES[0]) => {
      const canvas = requireCanvas();
      const fabric = fabricRef.current;
      if (!canvas || !fabric) return;
      if (canvas.getObjects().length >= EDITOR_LIMITS.maxObjects) {
        setError('Limite de 80 éléments atteinte.');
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
        setError('Limite de 80 éléments atteinte.');
        return;
      }
      const common = {
        left: canvas.width / 2 - 75,
        top: canvas.height / 2 - 75,
        fill: color.value,
        stroke: '#ffffff',
        strokeWidth: 2,
        originX: 'left' as const,
        originY: 'top' as const,
      };
      let object: FabricObject;
      if (kind === 'circle') {
        object = new fabric.Circle({ ...common, radius: 75 });
      } else if (kind === 'triangle') {
        object = new fabric.Triangle({ ...common, width: 150, height: 150 });
      } else {
        object = new fabric.Rect({ ...common, width: 150, height: 150 });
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
      const dimensions = validateDimensions(image.width, image.height);
      if (!dimensions.ok) {
        setError(dimensions.error);
        return;
      }

      const scale = Math.min(
        (canvas.width * 0.8) / image.width,
        (canvas.height * 0.8) / image.height,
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
  }, [commit, requireCanvas]);

  const duplicateSelected = useCallback(async () => {
    const canvas = requireCanvas();
    if (!canvas) return;
    const selected = canvas.getActiveObjects();
    if (selected.length === 0) return;
    if (canvas.getObjects().length + selected.length > EDITOR_LIMITS.maxObjects) {
      setError('Limite de 80 éléments atteinte.');
      return;
    }
    const copies = await Promise.all(selected.map((object) => object.clone()));
    copies.forEach((copy) => {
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
      shadow?: ShadowValue | null;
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
          object.set('fontSize', Math.max(8, Math.min(240, patch.fontSize)));
        }
        if (patch.opacity !== undefined) {
          object.set('opacity', Math.max(0, Math.min(1, patch.opacity)));
        }
        if (patch.textAlign !== undefined && 'textAlign' in object) {
          object.set('textAlign', patch.textAlign);
        }
        if (patch.stroke !== undefined) object.set('stroke', patch.stroke);
        if (patch.strokeWidth !== undefined) object.set('strokeWidth', patch.strokeWidth);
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
      canvas.setZoom(bounded);
      canvas.requestRenderAll();
      sync();
    },
    [requireCanvas, sync]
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

  const setTransparent = useCallback(
    (transparent: boolean) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      canvas.backgroundColor = transparent ? '' : '#0f172a';
      canvas.requestRenderAll();
      commit();
    },
    [commit, requireCanvas]
  );

  const clearCanvas = useCallback(() => {
    const canvas = requireCanvas();
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.clear();
    resetEraserTarget();
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas, resetEraserTarget]);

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
          quality: 0.92,
        });
      } finally {
        canvas.backgroundColor = previous;
        canvas.requestRenderAll();
      }
    },
    [requireCanvas, setError]
  );

  return {
    canvasElementRef,
    snapshot,
    addText,
    addEmoji,
    addShape,
    addImageFromFile,
    addImageFromUrl,
    deleteSelected,
    duplicateSelected,
    toggleLockSelected,
    selectLayer,
    toggleLayerVisibility,
    toggleLayerLock,
    moveLayer,
    deleteLayer,
    updateSelected,
    eraserActive: snapshot.eraserActive,
    eraserSize: snapshot.eraserSize,
    setEraserActive,
    setEraserSize,
    undo,
    redo,
    setZoom,
    fitToViewport,
    setFormat,
    setTransparent,
    clearCanvas,
    loadDocument,
    importDocument,
    exportDocument,
    exportImage,
  };
}
