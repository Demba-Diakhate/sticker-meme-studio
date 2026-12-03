'use client';

import { EDITOR_LIMITS, ERASER_SIZES } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

export function Sidebar({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const { snapshot } = editor;

  return (
    <aside aria-label="Réglages du document" className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-e1">
      <div>
        <h2 className="text-sm font-semibold text-ink">Document</h2>
        <p className="mt-1 text-xs text-muted">
          {mode === 'sticker'
            ? 'Fond transparent par défaut. Le format se change dans la barre d’actions.'
            : 'Le format se change dans la barre d’actions, même sans ouvrir cette bibliothèque.'}
        </p>
      </div>

      <div className="border-t border-line pt-4">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={snapshot.transparent}
            onChange={(event) => editor.setTransparent(event.target.checked)}
            className="size-4 accent-brand-600"
          />
          Fond transparent
        </label>
      </div>

      {mode === 'sticker' ? (
        <div className="border-t border-line pt-4">
          <p className="text-sm font-semibold text-ink">Taille de la gomme</p>
          <p className="mt-1 text-xs text-muted">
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
                    ? 'border-primary bg-primary-tint text-brand-700'
                    : 'border-line bg-surface-hover text-muted hover:bg-surface-active'
                )}
              >
                {size} px
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="border-t border-line pt-4 text-xs text-muted">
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
