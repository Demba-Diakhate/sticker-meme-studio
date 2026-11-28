'use client';

import type { RefObject } from 'react';

type EditorCanvasProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  width: number;
  height: number;
  ready: boolean;
};

export function EditorCanvas({ canvasRef, width, height, ready }: EditorCanvasProps) {
  return (
    <section aria-label="Zone de dessin" className="min-w-0">
      <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 sm:p-5">
        <div className="overflow-auto rounded-xl bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.08),transparent_70%)] p-2 sm:p-4">
          <div className="mx-auto w-fit">
            {/* Fabric.js gère les dimensions internes ; le conteneur parent autorise le défilement sur mobile. */}
            <canvas
              ref={canvasRef}
              className="block rounded-lg shadow-2xl shadow-black/50"
              aria-label={`Canvas ${width} par ${height} pixels`}
            />
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          {ready ? `${width} × ${height} px — glissez pour déplacer, poignées pour redimensionner` : 'Chargement du canvas…'}
        </p>
      </div>
    </section>
  );
}
