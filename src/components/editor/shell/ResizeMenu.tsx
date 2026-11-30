'use client';

import { Check, MoveHorizontal } from 'lucide-react';
import { messages } from '@/config/messages.fr.ts';
import { Popover } from '@/components/ui/Popover';
import type { EditorApi } from '@/hooks/use-editor';
import { EDITOR_FORMATS } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorMode } from '@/types/editor';

type ResizeMenuProps = {
  editor: EditorApi;
  mode: EditorMode;
};

/** Popover « Redimensionner » de la barre supérieure (UI_SPEC.md §8.8). */
export function ResizeMenu({ editor, mode }: ResizeMenuProps) {
  return (
    <Popover
      side="bottom"
      align="start"
      trigger={
        <button
          type="button"
          aria-label={messages['top.resize']}
          title={messages['top.resize']}
          className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-base font-medium text-ink hover:bg-surface-hover"
        >
          <MoveHorizontal aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
          <span className="hidden xl:inline">{messages['top.resize']}</span>
        </button>
      }
    >
      <p className="mb-2 text-sm font-semibold text-ink">{messages['top.resize']}</p>
      <div role="group" aria-label={messages['top.resize']} className="space-y-1">
        {EDITOR_FORMATS[mode].map((format) => {
          const active = editor.snapshot.formatId === format.id;
          return (
            <button
              key={format.id}
              type="button"
              aria-label={format.label}
              aria-pressed={active}
              onClick={() => editor.setFormat(format)}
              className={cn(
                'flex h-11 w-full items-center gap-2 rounded-md px-3 text-sm hover:bg-surface-hover',
                active ? 'bg-primary-tint text-primary' : 'text-ink'
              )}
            >
              <Check
                aria-hidden="true"
                className={cn('h-4 w-4', active ? 'opacity-100' : 'opacity-0')}
                strokeWidth={2}
              />
              <span className="flex-1 text-left">{format.label}</span>
              <span className="text-xs text-muted">
                {format.width} × {format.height} px
              </span>
            </button>
          );
        })}
      </div>
    </Popover>
  );
}
