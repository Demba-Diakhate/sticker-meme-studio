'use client';

import { useState } from 'react';
import { Check, MoveHorizontal } from 'lucide-react';
import { messages } from '@/config/messages.fr.ts';
import { Popover } from '@/components/ui/Popover';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Switch } from '@/components/ui/Switch';
import type { EditorApi } from '@/hooks/use-editor';
import { EDITOR_FORMATS } from '@/lib/editor/constants.ts';
import { validateCanvasDimensions } from '@/lib/editor/validation.ts';
import { cn } from '@/lib/utils/cn';
import type { EditorMode } from '@/types/editor';

type ResizeMenuProps = {
  editor: EditorApi;
  mode: EditorMode;
  onNotice?: (message: string) => void;
};

/** Popover « Redimensionner » de la barre supérieure (UI_SPEC.md §8.8). */
export function ResizeMenu({ editor, mode, onNotice }: ResizeMenuProps) {
  const [width, setWidth] = useState(String(editor.snapshot.width));
  const [height, setHeight] = useState(String(editor.snapshot.height));
  const [locked, setLocked] = useState(true);
  const [adapt, setAdapt] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function changeWidth(value: string) {
    setWidth(value);
    setError(null);
    if (locked) {
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed > 0) {
        const ratio = editor.snapshot.height / editor.snapshot.width;
        setHeight(String(Math.round(parsed * ratio)));
      }
    }
  }

  function changeHeight(value: string) {
    setHeight(value);
    setError(null);
    if (locked) {
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed > 0) {
        const ratio = editor.snapshot.width / editor.snapshot.height;
        setWidth(String(Math.round(parsed * ratio)));
      }
    }
  }

  function apply() {
    const nextWidth = Number(width);
    const nextHeight = Number(height);
    const check = validateCanvasDimensions(nextWidth, nextHeight);
    if (!check.ok) {
      setError(messages['format.invalid']);
      return;
    }
    editor.resizeDocument(nextWidth, nextHeight, adapt);
    setWidth(String(nextWidth));
    setHeight(String(nextHeight));
    setError(null);
    onNotice?.(messages['resize.done']);
  }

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
              onClick={() => {
                editor.setFormat(format);
                setWidth(String(format.width));
                setHeight(String(format.height));
              }}
              className={cn(
                'flex h-11 w-full items-center gap-2 rounded-md px-3 text-sm hover:bg-surface-hover',
                active ? 'bg-primary-tint text-brand-700' : 'text-ink'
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

      <div className="mt-3 space-y-3 border-t border-line pt-3">
        <p className="text-sm font-semibold text-ink">{messages['resize.custom']}</p>
        <div className="grid grid-cols-2 gap-2">
          <Field
            label={messages['common.width']}
            name="resize-width"
            type="number"
            min={50}
            max={4096}
            value={width}
            onChange={(event) => changeWidth(event.target.value)}
          />
          <Field
            label={messages['common.height']}
            name="resize-height"
            type="number"
            min={50}
            max={4096}
            value={height}
            onChange={(event) => changeHeight(event.target.value)}
          />
        </div>
        {error ? <p role="alert" className="text-xs text-danger">{error}</p> : null}
        <Switch
          label={messages['resize.lockRatio']}
          checked={locked}
          onCheckedChange={setLocked}
        />
        <Switch
          label={messages['resize.adaptContent']}
          checked={adapt}
          onCheckedChange={setAdapt}
        />
        <Button className="h-11 w-full" onClick={apply}>
          <Check aria-hidden="true" className="h-4 w-4" />
          {messages['resize.apply']}
        </Button>
      </div>
    </Popover>
  );
}
