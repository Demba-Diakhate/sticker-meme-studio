'use client';

import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';

export function Layers({ editor }: { editor: EditorApi }) {
  const layers = [...editor.snapshot.layers].reverse();

  return (
    <section aria-label="Calques" className="rounded-2xl border border-line bg-surface p-4 shadow-e1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Calques</h2>
        <p className="text-xs text-muted">{layers.length} élément(s)</p>
      </div>

      {layers.length === 0 ? (
        <p className="mt-3 text-xs text-muted">Ajoutez un élément pour créer un calque.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {layers.map((layer) => (
            <li
              key={layer.index}
              className={cn(
                'flex items-center gap-1 rounded-xl border px-2 py-1.5',
                editor.snapshot.selectedIndex === layer.index
                  ? 'border-primary/70 bg-primary-tint'
                  : 'border-line bg-surface-hover'
              )}
            >
              <button
                type="button"
                onClick={() => editor.selectLayer(layer.index)}
                className={cn(
                  'min-w-0 flex-1 truncate rounded-lg px-1 py-1 text-left text-xs',
                  layer.visible ? 'text-ink' : 'text-muted line-through',
                  'hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
                )}
                title={`Sélectionner : ${layer.label}`}
              >
                {layer.label}
              </button>
              <button
                type="button"
                onClick={() => editor.toggleLayerVisibility(layer.index)}
                aria-label={layer.visible ? `Masquer ${layer.label}` : `Afficher ${layer.label}`}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"
              >
                {layer.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => editor.toggleLayerLock(layer.index)}
                aria-label={layer.locked ? `Déverrouiller ${layer.label}` : `Verrouiller ${layer.label}`}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"
              >
                {layer.locked ? <Lock className="size-4" /> : <Unlock className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => editor.moveLayer(layer.index, 'up')}
                aria-label={`Monter ${layer.label}`}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.moveLayer(layer.index, 'down')}
                aria-label={`Descendre ${layer.label}`}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.deleteLayer(layer.index)}
                aria-label={`Supprimer ${layer.label}`}
                className="rounded-lg p-1.5 text-danger hover:bg-danger/10"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
