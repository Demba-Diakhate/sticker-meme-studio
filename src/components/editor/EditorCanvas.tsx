'use client';

import type { RefObject } from 'react';

type EditorCanvasProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  width: number;
  height: number;
  ready: boolean;
  transparent?: boolean;
};

const CHECKERBOARD =
  'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)';

export function EditorCanvas({
  canvasRef,
  width,
  height,
  ready,
  transparent = false,
}: EditorCanvasProps) {
  return (
    <section aria-label="Zone de dessin" className="min-w-0">
      <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 shadow-2xl shadow-black/40 sm:p-5">
        <div
          className="overflow-auto rounded-xl border border-white/5 bg-slate-950/70 p-2 sm:p-4"
          style={
            transparent
              ? { backgroundImage: CHECKERBOARD, backgroundSize: '20px 20px' }
              : undefined
          }
        >
          <div className="mx-auto w-fit">
            {/* Fabric.js gère les dimensions internes ; le conteneur parent autorise le défilement sur mobile. */}
            <canvas
              ref={canvasRef}
              className="block rounded-lg shadow-xl shadow-black/50"
              aria-label={`Canvas ${width} par ${height} pixels`}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>{ready ? `${width} × ${height} px — glissez pour déplacer, poignées pour redimensionner` : 'Chargement du canvas…'}</p>
          <span className="rounded-full bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Aperçu
          </span>
        </div>
      </div>
    </section>
  );
}
