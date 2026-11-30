'use client';

import {
  Copy,
  Eraser,
  Lock,
  Maximize2,
  Redo2,
  Trash2,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react';
import { EDITOR_LIMITS } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

type ToolButtonProps = {
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  active?: boolean;
  onClick: () => void;
};

function ToolButton({ label, icon: Icon, disabled, active, onClick }: ToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        'grid size-8 shrink-0 sm:size-9 place-items-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400',
        active && 'bg-violet-500/20 text-violet-200 ring-1 ring-inset ring-violet-400/40'
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

export function Toolbar({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const { snapshot } = editor;
  const hasSelection = snapshot.selectedCount > 0;
  const isLocked = snapshot.selectedLocked;

  return (
    <div className="flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto rounded-xl border border-white/10 bg-slate-900/70 px-1 py-1 sm:flex-wrap sm:gap-1 sm:overflow-visible sm:px-2 sm:py-1.5">
      <ToolButton
        label="Annuler"
        icon={Undo2}
        disabled={snapshot.historyCount <= 1}
        onClick={() => void editor.undo()}
      />
      <ToolButton
        label="Rétablir"
        icon={Redo2}
        disabled={snapshot.futureCount === 0}
        onClick={() => void editor.redo()}
      />
      <span className="mx-1 h-5 w-px shrink-0 bg-white/10" aria-hidden="true" />
      <ToolButton
        label="Dupliquer"
        icon={Copy}
        disabled={!hasSelection}
        onClick={() => void editor.duplicateSelected()}
      />
      <ToolButton
        label={isLocked ? 'Déverrouiller' : 'Verrouiller'}
        icon={isLocked ? Unlock : Lock}
        disabled={!hasSelection}
        active={isLocked}
        onClick={editor.toggleLockSelected}
      />
      <ToolButton
        label="Supprimer"
        icon={Trash2}
        disabled={!hasSelection}
        onClick={editor.deleteSelected}
      />
      {mode === 'sticker' ? (
        <ToolButton
          label="Gomme"
          icon={Eraser}
          active={snapshot.eraserActive}
          onClick={() => editor.setEraserActive(!snapshot.eraserActive)}
        />
      ) : null}
      {/* Sur téléphone, la barre défile horizontalement : garder Ajuster et le zoom au début. */}
      <div className="order-first flex items-center gap-0.5 sm:order-none sm:gap-1">
        <ToolButton
          label="Ajuster à l’écran"
          icon={Maximize2}
          onClick={() => {
            editor.setZoom(1);
            editor.fitToViewport();
          }}
        />
        <ToolButton
          label="Zoom arrière"
          icon={ZoomOut}
          onClick={() => editor.setZoom(snapshot.zoom - 0.25)}
        />
        <span className="hidden min-w-12 text-center text-xs text-slate-300 sm:inline" aria-live="polite">
          {Math.round(snapshot.zoom * 100)} %
        </span>
        <ToolButton
          label="Zoom avant"
          icon={ZoomIn}
          onClick={() => editor.setZoom(snapshot.zoom + 0.25)}
        />
      </div>
      <span className="ml-auto hidden whitespace-nowrap px-2 text-xs text-slate-400 sm:inline">
        {snapshot.objectCount} / {EDITOR_LIMITS.maxObjects} éléments
      </span>
    </div>
  );
}
