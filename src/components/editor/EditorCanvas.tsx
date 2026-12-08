'use client';

import type { ReactNode, RefObject } from 'react';
import type { GuideLine } from '@/types/editor';

type EditorCanvasProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  viewportRef?: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  ready: boolean;
  displayScale?: number;
  zoom?: number;
  transparent?: boolean;
  guides?: readonly GuideLine[];
  overlay?: ReactNode;
};

/**
 * Damier de 8 px (motif de 16 px) pour le fond transparent (UI_SPEC.md §9.1).
 * Le motif est purement décoratif et n'est jamais exporté.
 */
const CHECKERBOARD_STYLE = {
  backgroundColor: 'var(--checker-a)',
  backgroundImage:
    'linear-gradient(45deg, var(--checker-b) 25%, transparent 25%), linear-gradient(-45deg, var(--checker-b) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--checker-b) 75%), linear-gradient(-45deg, transparent 75%, var(--checker-b) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
} as const;

/** Page blanche aux dimensions du projet, ombre `--shadow-page`, sans rayon (UI_SPEC.md §9.1). */
export function EditorCanvas({
  canvasRef,
  viewportRef,
  width,
  height,
  ready,
  displayScale = 1,
  zoom = 1,
  transparent = false,
  guides = [],
  overlay,
}: EditorCanvasProps) {
  const scaleLabel = Math.round(zoom * 100);
  const sceneScale = Math.max(0.1, displayScale * zoom);

  return (
    <section
      aria-label="Zone de dessin"
      data-testid="workspace"
      className="relative h-full min-h-0 min-w-0 flex-1"
    >
      {/* Zone de mesure indépendante du canvas : le ResizeObserver ne réagit pas à sa propre correction. */}
      <div
        ref={viewportRef}
        data-testid="canvas-viewport"
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div className="relative w-fit shadow-page-elevated" data-canvas-page data-testid="canvas-host">
          {transparent ? (
            <div
              aria-hidden="true"
              data-testid="canvas-checkerboard"
              className="absolute inset-0"
              style={CHECKERBOARD_STYLE}
            />
          ) : null}
          {/* Fabric.js gère les dimensions internes ; l'affichage est ajusté via cssOnly. */}
          <canvas
            ref={canvasRef}
            className={transparent ? 'relative block' : 'relative block bg-white'}
            aria-label={`Canvas ${width} par ${height} pixels`}
          />
          {guides.map((guide, index) => (
            <span
              key={`${guide.axis}-${guide.position}-${index}`}
              aria-hidden="true"
              className="pointer-events-none absolute bg-[var(--guide)]"
              style={
                guide.axis === 'x'
                  ? {
                      left: guide.position * sceneScale,
                      top: guide.start * sceneScale,
                      width: 1,
                      height: Math.max(1, (guide.end - guide.start) * sceneScale),
                    }
                  : {
                      top: guide.position * sceneScale,
                      left: guide.start * sceneScale,
                      height: 1,
                      width: Math.max(1, (guide.end - guide.start) * sceneScale),
                    }
              }
            />
          ))}
          {overlay}
        </div>
      </div>
      <p className="sr-only">
        {ready
          ? `${width} × ${height} px — affiché à ${scaleLabel} %`
          : 'Chargement du canvas…'}
      </p>
    </section>
  );
}
