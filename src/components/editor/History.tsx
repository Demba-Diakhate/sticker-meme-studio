'use client';

import { Redo2, RotateCcw, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { EditorApi } from '@/hooks/use-editor';

export function History({ editor }: { editor: EditorApi }) {
  const { snapshot } = editor;

  return (
    <section aria-label="Historique" className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <h2 className="text-sm font-semibold text-white">Historique</h2>
      <p className="mt-1 text-xs text-slate-400">
        {Math.max(0, snapshot.historyCount - 1)} annulation(s) · {snapshot.futureCount} rétablissement(s)
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          className="px-3 py-2 text-xs"
          onClick={() => void editor.undo()}
          disabled={snapshot.historyCount <= 1}
        >
          <Undo2 className="size-4" /> Annuler
        </Button>
        <Button
          variant="secondary"
          className="px-3 py-2 text-xs"
          onClick={() => void editor.redo()}
          disabled={snapshot.futureCount === 0}
        >
          <Redo2 className="size-4" /> Rétablir
        </Button>
        <Button
          variant="ghost"
          className="px-3 py-2 text-xs text-rose-300"
          onClick={editor.clearCanvas}
          disabled={snapshot.objectCount === 0}
        >
          <RotateCcw className="size-4" /> Tout effacer
        </Button>
      </div>
    </section>
  );
}
