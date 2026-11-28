'use client';

import {
  Copy,
  Eraser,
  Lock,
  Redo2,
  Trash2,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

export function Toolbar({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const { snapshot } = editor;
  const hasSelection = snapshot.selectedCount > 0;
  const isLocked = snapshot.selectedLocked;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/70 p-3">
      <Button variant="secondary" className="px-3" onClick={() => void editor.undo()} disabled={snapshot.historyCount <= 1} aria-label="Annuler">
        <Undo2 className="size-4" /> Annuler
      </Button>
      <Button variant="secondary" className="px-3" onClick={() => void editor.redo()} disabled={snapshot.futureCount === 0} aria-label="Rétablir">
        <Redo2 className="size-4" /> Rétablir
      </Button>
      <span className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />
      <Button variant="secondary" className="px-3" onClick={() => void editor.duplicateSelected()} disabled={!hasSelection} aria-label="Dupliquer">
        <Copy className="size-4" /> Dupliquer
      </Button>
      <Button variant="secondary" className="px-3" onClick={editor.toggleLockSelected} disabled={!hasSelection} aria-label={isLocked ? 'Déverrouiller' : 'Verrouiller'}>
        {isLocked ? <Unlock className="size-4" /> : <Lock className="size-4" />} Verrouiller
      </Button>
      <Button variant="secondary" className="px-3" onClick={editor.deleteSelected} disabled={!hasSelection} aria-label="Supprimer">
        <Trash2 className="size-4" /> Supprimer
      </Button>
      {mode === 'sticker' ? (
        <Button
          variant="secondary"
          className={cn('px-3', snapshot.eraserActive && 'ring-1 ring-violet-400 bg-violet-500/20')}
          aria-pressed={snapshot.eraserActive}
          aria-label="Gomme"
          onClick={() => editor.setEraserActive(!snapshot.eraserActive)}
        >
          <Eraser className="size-4" /> Gomme
        </Button>
      ) : null}
      <span className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />
      <Button variant="secondary" className="px-3" onClick={() => editor.setZoom(snapshot.zoom - 0.25)} aria-label="Zoom arrière">
        <ZoomOut className="size-4" />
      </Button>
      <span className="min-w-12 text-center text-xs text-slate-300" aria-live="polite">
        {Math.round(snapshot.zoom * 100)} %
      </span>
      <Button variant="secondary" className="px-3" onClick={() => editor.setZoom(snapshot.zoom + 0.25)} aria-label="Zoom avant">
        <ZoomIn className="size-4" />
      </Button>
      <span className="ml-auto text-xs text-slate-400">{snapshot.objectCount} / 80 éléments</span>
    </div>
  );
}
