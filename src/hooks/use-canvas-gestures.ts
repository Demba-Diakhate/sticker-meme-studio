'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useEditorUi } from '@/features/editor/ui-store.ts';
import type { EditorApi } from '@/hooks/use-editor.ts';

type CanvasGestureCallbacks = {
  onEmptyTap?: () => void;
  onDoubleTapEmpty?: (clientX: number, clientY: number) => void;
  onLongPress?: (clientX: number, clientY: number) => void;
};

type PointerState = {
  x: number;
  y: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startTime: number;
  target: boolean;
  moved: boolean;
};

const DRAG_THRESHOLD = 6;
const LONG_PRESS_DELAY = 450;
const LONG_PRESS_MOVE = 8;
const DOUBLE_TAP_DELAY = 320;
const PINCH_TARGET_MARGIN = 24;

function distance(a: PointerState, b: PointerState): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function angle(a: PointerState, b: PointerState): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/**
 * Gestes tactiles du canvas (UI_SPEC.md §17). Seuls les Pointer Events sont
 * utilisés ; Fabric reste l'unique source de vérité pour les objets.
 */
export function useCanvasGestures(
  stageRef: RefObject<HTMLElement | null>,
  editor: EditorApi,
  callbacks: CanvasGestureCallbacks
) {
  const editorRef = useRef(editor);
  const callbacksRef = useRef(callbacks);
  const fitMode = useEditorUi((state) => state.fitMode);
  const fitModeRef = useRef(fitMode);

  useEffect(() => {
    editorRef.current = editor;
    callbacksRef.current = callbacks;
    fitModeRef.current = fitMode;
  }, [editor, callbacks, fitMode]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const pointers = new Map<number, PointerState>();
    let longPressTimer: number | null = null;
    let lastTap = 0;
    let lastObjectTap = 0;
    let suppressCompatMouse = false;
    let pinch: {
      distance: number;
      zoom: number;
      angle: number;
      bounds: { width: number; height: number; angle: number } | null;
      scale: number;
      rotation: number;
    } | null = null;

    function clearLongPress() {
      if (longPressTimer !== null) {
        window.clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }

    function insideSelection(pointer: PointerState): boolean {
      const bounds = editorRef.current.snapshot.selectedBounds;
      if (!bounds || editorRef.current.snapshot.selectedCount === 0) return false;
      const canvas = document.querySelector<HTMLCanvasElement>('canvas.lower-canvas');
      if (!canvas) return false;
      const rect = canvas.getBoundingClientRect();
      const scale = Math.max(
        0.1,
        editorRef.current.snapshot.zoom * editorRef.current.snapshot.displayScale
      );
      const left = rect.left + bounds.left * scale - PINCH_TARGET_MARGIN;
      const top = rect.top + bounds.top * scale - PINCH_TARGET_MARGIN;
      const right = rect.left + (bounds.left + bounds.width) * scale + PINCH_TARGET_MARGIN;
      const bottom = rect.top + (bounds.top + bounds.height) * scale + PINCH_TARGET_MARGIN;
      return pointer.x >= left && pointer.x <= right && pointer.y >= top && pointer.y <= bottom;
    }

    function startPinch() {
      const [first, second] = [...pointers.values()];
      if (!first || !second) return;
      const bounds = editorRef.current.snapshot.selectedBounds;
      clearsLongPressAndPinch();
      const onObject =
        editorRef.current.snapshot.selectedCount > 0 &&
        insideSelection(first) &&
        insideSelection(second);
      pinch = {
        distance: Math.max(1, distance(first, second)),
        zoom: editorRef.current.snapshot.zoom,
        angle: angle(first, second),
        bounds:
          onObject && bounds
            ? { ...bounds, angle: editorRef.current.snapshot.selectedAngle }
            : null,
        scale: 1,
        rotation: 0,
      };
      first.moved = true;
      second.moved = true;
    }

    function clearsLongPressAndPinch() {
      clearLongPress();
    }

    function onPointerDown(event: PointerEvent) {
      if (event.pointerType !== 'touch') return;
      // Les boutons de la mini-barre ne sont pas des gestes canvas : sans ce
      // garde-fou, le toucher du vide désélectionne avant le clic et le
      // bouton perd l’événement (mini-barre en pointer-events:none).
      const origin = event.target as HTMLElement | null;
      if (
        origin?.closest(
          '[data-testid="qa-more"], [data-testid="qa-delete"], [data-testid="qa-duplicate"], [data-testid="qa-lock"]',
        )
      ) {
        return;
      }
      const target = editorRef.current.hitTest(event.clientX, event.clientY);
      // Un appui tactile sur un objet ne doit pas produire de clic de
      // compatibilité souris après coup (il fermerait une feuille ouverte).
      if (target) event.preventDefault();
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        startTime: performance.now(),
        target,
        moved: false,
      });

      if (pointers.size === 2) {
        event.preventDefault();
        startPinch();
        return;
      }
      if (pointers.size > 2 || !target) return;
      longPressTimer = window.setTimeout(() => {
        if (navigator.vibrate) navigator.vibrate(20);
        suppressCompatMouse = true;
        callbacksRef.current.onLongPress?.(event.clientX, event.clientY);
        const pointer = pointers.get(event.pointerId);
        if (pointer) pointer.moved = true;
      }, LONG_PRESS_DELAY);
    }

    function onPointerMove(event: PointerEvent) {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const travelled = Math.hypot(
        event.clientX - pointer.startX,
        event.clientY - pointer.startY
      );
      if (travelled > LONG_PRESS_MOVE) clearLongPress();
      if (travelled > DRAG_THRESHOLD) pointer.moved = true;

      if (pointers.size === 2 && pinch) {
        event.preventDefault();
        const [first, second] = [...pointers.values()];
        const scale = Math.max(0.2, Math.min(5, distance(first, second) / pinch.distance));
        const rotation = angle(first, second) - pinch.angle;
        const midX = (first.x + second.x) / 2;
        const midY = (first.y + second.y) / 2;

        if (pinch.bounds) {
          editorRef.current.updateSelected({
            width: pinch.bounds.width * scale,
            height: pinch.bounds.height * scale,
            angle: pinch.bounds.angle + rotation,
          });
        } else {
          editorRef.current.zoomAroundPoint(pinch.zoom * scale, midX, midY);
        }
        pinch.scale = scale;
        pinch.rotation = rotation;
        return;
      }

      if (pointers.size === 1 && !pointer.target && pointer.moved && !fitModeRef.current) {
        event.preventDefault();
        editorRef.current.panBy(event.clientX - pointer.lastX, event.clientY - pointer.lastY);
      }
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
    }

    function onPointerUp(event: PointerEvent) {
      clearLongPress();
      const pointer = pointers.get(event.pointerId);
      pointers.delete(event.pointerId);
      if (!pointer) return;
      if (pointers.size < 2) pinch = null;

      if (pointer.moved) return;
      const now = performance.now();
      if (pointer.target) {
        // Double toucher sur un objet texte : édition directe (§16.6).
        if (now - lastObjectTap < DOUBLE_TAP_DELAY) {
          lastObjectTap = 0;
          editorRef.current.editSelectedText();
        } else {
          lastObjectTap = now;
        }
        return;
      }
      const isDoubleTap = now - lastTap < DOUBLE_TAP_DELAY;
      if (isDoubleTap) {
        callbacksRef.current.onDoubleTapEmpty?.(event.clientX, event.clientY);
        lastTap = 0;
      } else {
        callbacksRef.current.onEmptyTap?.();
        lastTap = now;
      }
    }

    function onContextMenu(event: MouseEvent) {
      event.preventDefault();
    }

    function onTouchEnd(event: TouchEvent) {
      if (!suppressCompatMouse) return;
      suppressCompatMouse = false;
      event.preventDefault();
      event.stopPropagation();
    }

    // Après un appui long, le relâchement ne doit pas atteindre le canvas :
    // Fabric passerait en édition de texte (et la feuille se fermerait).
    function onPointerUpCapture(event: PointerEvent) {
      if (!suppressCompatMouse) return;
      pointers.delete(event.pointerId);
      event.preventDefault();
      event.stopPropagation();
    }

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('contextmenu', onContextMenu);
    stage.addEventListener('touchend', onTouchEnd, { passive: false, capture: true });
    stage.addEventListener('pointerup', onPointerUpCapture, true);
    return () => {
      clearLongPress();
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      stage.removeEventListener('contextmenu', onContextMenu);
      stage.removeEventListener('touchend', onTouchEnd, { capture: true });
      stage.removeEventListener('pointerup', onPointerUpCapture, true);
    };
  }, [stageRef]);
}
