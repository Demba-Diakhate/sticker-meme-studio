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
import {
  validateCanvasDocument,
  validateColor,
  validateDimensions,
  validateImageFile,
  validateImageSource,
  validateRemoteImageUrl,
  validateText,
} from '@/lib/editor/validation';
import type {
  EditorDocument,
  EditorFormat,
  EditorMode,
  EditorSnapshot,
  ExportImageOptions,
} from '@/types/editor';

type FabricModule = typeof import('fabric');
type ShapeKind = 'rect' | 'circle' | 'triangle';

const INITIAL_SNAPSHOT: EditorSnapshot = {
  ready: false,
  width: 0,
  height: 0,
  formatId: '',
  zoom: 1,
  objectCount: 0,
  selectedCount: 0,
  selectedType: null,
  selectedText: '',
  selectedFill: '#ffffff',
  selectedFontSize: 48,
  selectedOpacity: 1,
  selectedLocked: false,
  selectedIndex: null,
  historyCount: 0,
  futureCount: 0,
  imageCount: 0,
  transparent: false,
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
  }) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  setZoom: (zoom: number) => void;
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
  const [snapshot, setSnapshot] = useState<EditorSnapshot>(INITIAL_SNAPSHOT);

  const setError = useCallback((error: string | null) => {
    setSnapshot((current) => ({ ...current, error }));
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
    const objects = canvas.getObjects();
    const active = canvas.getActiveObjects();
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
      objectCount: objects.length,
      selectedCount: active.length,
      selectedType: selected ? objectType(selected) : null,
      selectedText: typeof selectedText === 'string' ? selectedText : '',
      selectedFill: typeof selected?.fill === 'string' ? selected.fill : '#ffffff',
      selectedFontSize: Number((selected as { fontSize?: number } | undefined)?.fontSize) || 48,
      selectedOpacity: Number(selected?.opacity ?? 1),
      selectedLocked: selected?.selectable === false,
      selectedIndex: selected ? objects.indexOf(selected) : null,
      historyCount: undoRef.current.length,
      futureCount: redoRef.current.length,
      imageCount: objects.filter(isImageObject).length,
      transparent: !canvas.backgroundColor,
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

  const restore = useCallback(
    async (json: string) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return;
      restoringRef.current = true;
      try {
        const document = JSON.parse(json) as EditorDocument;
        canvas.discardActiveObject();
        canvas.setDimensions({ width: document.width, height: document.height });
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
    [sync]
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
  }, [commit, mode, serialize, setError, sync]);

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
      });
      canvas.add(image);
      canvas.setActiveObject(image);
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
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
    (patch: { text?: string; fill?: string; fontSize?: number; opacity?: number }) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      const selected = canvas.getActiveObjects();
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
      selected.forEach((object) => {
        if (patch.text !== undefined && 'text' in object) object.set('text', patch.text);
        if (patch.fill !== undefined) object.set('fill', patch.fill);
        if (patch.fontSize !== undefined && 'fontSize' in object) {
          object.set('fontSize', Math.max(8, Math.min(240, patch.fontSize)));
        }
        if (patch.opacity !== undefined) {
          object.set('opacity', Math.max(0, Math.min(1, patch.opacity)));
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

  const setFormat = useCallback(
    (format: EditorFormat) => {
      const canvas = requireCanvas();
      if (!canvas) return;
      canvas.setDimensions({ width: format.width, height: format.height });
      canvas.requestRenderAll();
      setError(null);
      commit();
    },
    [commit, requireCanvas, setError]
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
    canvas.requestRenderAll();
    commit();
  }, [commit, requireCanvas]);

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
      const previous = canvas.backgroundColor;
      if (options.transparent) canvas.backgroundColor = '';
      try {
        const multiplier = Math.max(0.25, Math.min(4, options.multiplier));
        return canvas.toDataURL({
          format: options.format,
          multiplier,
          quality: 0.92,
        });
      } finally {
        canvas.backgroundColor = previous;
        canvas.requestRenderAll();
      }
    },
    [requireCanvas]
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
    undo,
    redo,
    setZoom,
    setFormat,
    setTransparent,
    clearCanvas,
    loadDocument,
    importDocument,
    exportDocument,
    exportImage,
  };
}
