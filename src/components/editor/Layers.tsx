'use client';

import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';

export function Layers({ editor }: { editor: EditorApi }) {
  const layers = [...editor.snapshot.layers].reverse();

  return (
    <section aria-label="Calques" className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">Calques</h2>
        <p className="text-xs text-slate-400">{layers.length} élément(s)</p>
      </div>

      {layers.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">Ajoutez un élément pour créer un calque.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {layers.map((layer) => (
            <li
              key={layer.index}
              className={cn(
                'flex items-center gap-1 rounded-xl border px-2 py-1.5',
                editor.snapshot.selectedIndex === layer.index
                  ? 'border-violet-400/70 bg-violet-500/15'
                  : 'border-white/10 bg-white/5'
              )}
            >
              <button
                type="button"
                onClick={() => editor.selectLayer(layer.index)}
                className={cn(
                  'min-w-0 flex-1 truncate rounded-lg px-1 py-1 text-left text-xs',
                  layer.visible ? 'text-slate-200' : 'text-slate-500 line-through',
                  'hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400'
                )}
                title={`Sélectionner : ${layer.label}`}
              >
                {layer.label}
              </button>
              <button
                type="button"
                onClick={() => editor.toggleLayerVisibility(layer.index)}
                aria-label={layer.visible ? `Masquer ${layer.label}` : `Afficher ${layer.label}`}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                {layer.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => editor.toggleLayerLock(layer.index)}
                aria-label={layer.locked ? `Déverrouiller ${layer.label}` : `Verrouiller ${layer.label}`}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                {layer.locked ? <Lock className="size-4" /> : <Unlock className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => editor.moveLayer(layer.index, 'up')}
                aria-label={`Monter ${layer.label}`}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <ArrowUp className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.moveLayer(layer.index, 'down')}
                aria-label={`Descendre ${layer.label}`}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <ArrowDown className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.deleteLayer(layer.index)}
                aria-label={`Supprimer ${layer.label}`}
                className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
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
