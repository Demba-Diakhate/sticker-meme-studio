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
      className="flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-1 py-1"
    >
      <span className="hidden px-1 text-2xs font-semibold uppercase tracking-widest text-muted sm:inline">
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
            'rounded-md px-2 text-xs font-semibold transition',
            snapshot.formatId === format.id
              ? 'bg-primary-tint text-primary ring-1 ring-inset ring-primary/30'
              : 'text-muted hover:bg-surface-hover hover:text-ink'
          )}
        >
          {format.shortLabel}
        </button>
      ))}
    </div>
  );
}
