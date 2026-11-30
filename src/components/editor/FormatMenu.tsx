'use client';

import {
  RectangleHorizontal,
  RectangleVertical,
  Square,
  type LucideIcon,
} from 'lucide-react';
import { EDITOR_FORMATS } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

const COMPACT_ICONS: Record<string, LucideIcon> = {
  'meme-carre': Square,
  'meme-portrait': RectangleVertical,
  'meme-paysage': RectangleHorizontal,
  'sticker-whatsapp': Square,
};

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
      {EDITOR_FORMATS[mode].map((format) => {
        const Icon = COMPACT_ICONS[format.id] ?? Square;
        return (
          <button
            key={format.id}
            type="button"
            onClick={() => editor.setFormat(format)}
            aria-label={format.label}
            aria-pressed={snapshot.formatId === format.id}
            title={format.label}
            className={cn(
              'flex min-h-11 min-w-11 items-center justify-center rounded-md text-xs font-semibold transition min-[380px]:h-auto min-[380px]:w-auto min-[380px]:px-2',
              snapshot.formatId === format.id
                ? 'bg-primary-tint text-brand-700 ring-1 ring-inset ring-primary/30'
                : 'text-muted hover:bg-surface-hover hover:text-ink'
            )}
          >
            <Icon aria-hidden="true" className="h-5 w-5 min-[380px]:hidden" strokeWidth={1.75} />
            <span className="hidden min-[380px]:inline">{format.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
