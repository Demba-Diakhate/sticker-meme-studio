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

const CHECKERBOARD =
  'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)';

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
  const scaleLabel = Math.round(displayScale * 100);
  const sceneScale = Math.max(0.1, displayScale * zoom);

  return (
    <section aria-label="Zone de dessin" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/10 bg-slate-900/70 p-3 shadow-2xl shadow-black/40 sm:p-5">
        <div
          className="relative min-h-0 flex-1 rounded-xl border border-white/5 bg-slate-950/70 p-2 sm:p-4"
          style={
            transparent
              ? { backgroundImage: CHECKERBOARD, backgroundSize: '20px 20px' }
              : undefined
          }
        >
          {/* Zone de mesure indépendante du canvas : sinon le ResizeObserver réagit à sa propre correction. */}
          <div
            ref={viewportRef}
            data-testid="canvas-viewport"
            className="absolute inset-2 flex items-center justify-center overflow-hidden sm:inset-4"
          >
            <div className="relative w-fit">
              {/* Fabric.js gère les dimensions internes ; l'affichage est ajusté via cssOnly. */}
              <canvas
                ref={canvasRef}
                className="block rounded-lg shadow-xl shadow-black/50"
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
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <p>
            {ready
              ? `${width} × ${height} px — glissez pour déplacer, poignées pour redimensionner · affiché à ${scaleLabel} %`
              : 'Chargement du canvas…'}
          </p>
          <span className="rounded-full bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
            Aperçu
          </span>
        </div>
      </div>
    </section>
  );
}
