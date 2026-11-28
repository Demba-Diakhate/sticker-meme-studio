'use client';

import { EDITOR_FORMATS, EDITOR_LIMITS, ERASER_SIZES } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

export function Sidebar({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const { snapshot } = editor;

  return (
    <aside aria-label="Réglages du document" className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <div>
        <h2 className="text-sm font-semibold text-white">Format</h2>
        <p className="mt-1 text-xs text-slate-400">
          {mode === 'sticker' ? 'Fond transparent par défaut.' : 'Choisissez un format de départ.'}
        </p>
        <div className="mt-3 space-y-2">
          {EDITOR_FORMATS[mode].map((format) => (
            <button
              key={format.id}
              type="button"
              onClick={() => editor.setFormat(format)}
              aria-pressed={snapshot.formatId === format.id}
              className={cn(
                'w-full rounded-xl border px-3 py-2 text-left text-sm transition',
                snapshot.formatId === format.id
                  ? 'border-violet-400 bg-violet-500/15 text-white'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              )}
            >
              {format.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 pt-4">
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={snapshot.transparent}
            onChange={(event) => editor.setTransparent(event.target.checked)}
            className="size-4 accent-violet-500"
          />
          Fond transparent
        </label>
      </div>

      {mode === 'sticker' ? (
        <div className="border-t border-white/10 pt-4">
          <p className="text-sm font-semibold text-white">Taille de la gomme</p>
          <p className="mt-1 text-xs text-slate-400">
            Activez la gomme, puis glissez sur le sticker pour effacer des pixels de l’image.
          </p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Taille de la gomme">
            {ERASER_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => editor.setEraserSize(size)}
                aria-pressed={snapshot.eraserSize === size}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs transition',
                  snapshot.eraserSize === size
                    ? 'border-violet-400 bg-violet-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                )}
              >
                {size} px
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="border-t border-white/10 pt-4 text-xs text-slate-400">
        <p>Limites appliquées :</p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>{EDITOR_LIMITS.maxObjects} éléments maximum</li>
          <li>{EDITOR_LIMITS.maxImagesPerProject} images maximum</li>
          <li>{Math.round(EDITOR_LIMITS.maxImageBytes / 1024 / 1024)} Mo par image</li>
          <li>{EDITOR_LIMITS.maxImageDimension} px par côté</li>
        </ul>
      </div>
    </aside>
  );
}
