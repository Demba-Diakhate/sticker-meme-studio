'use client';

import { EDITOR_FORMATS } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

/** Sélecteur de format compact, accessible même quand les panneaux sont fermés. */
export function FormatMenu({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const { snapshot } = editor;

  return (
    <div
      role="group"
      aria-label="Format du document"
      className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-slate-900/70 px-1 py-1"
    >
      <span className="hidden px-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500 sm:inline">
        Format
      </span>
      {EDITOR_FORMATS[mode].map((format) => (
        <button
          key={format.id}
          type="button"
          onClick={() => editor.setFormat(format)}
          aria-label={format.label}
          aria-pressed={snapshot.formatId === format.id}
          title={format.label}
          className={cn(
            'rounded-lg px-2 text-xs font-semibold transition',
            snapshot.formatId === format.id
              ? 'bg-violet-500/20 text-violet-100 ring-1 ring-inset ring-violet-400/40'
              : 'text-slate-400 hover:bg-white/10 hover:text-white'
          )}
        >
          {format.shortLabel}
        </button>
      ))}
    </div>
  );
}
