'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/editor/Sidebar';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { DEFAULT_COLOR_PALETTE } from '@/lib/editor/constants.ts';
import type { EditorMode } from '@/types/editor';
import { PanelSection } from './PanelParts';

export function BackgroundPanel({
  editor,
  mode,
}: {
  editor: EditorApi;
  mode: EditorMode;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <PanelSection title={messages['context.transparent']}>
        <button
          type="button"
          aria-pressed={editor.snapshot.transparent || mode === 'sticker'}
          onClick={() => {
            setSelected(null);
            editor.setTransparent(true);
          }}
          style={{
            backgroundImage:
              'linear-gradient(45deg, var(--checker-b) 25%, transparent 25%), linear-gradient(-45deg, var(--checker-b) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--checker-b) 75%), linear-gradient(-45deg, transparent 75%, var(--checker-b) 75%)',
            backgroundSize: '16px 16px',
            backgroundColor: 'var(--checker-a)',
          }}
          className={`flex h-16 w-full items-center justify-center rounded-lg border border-line text-sm font-medium text-ink hover:bg-surface-hover ${
            editor.snapshot.transparent || mode === 'sticker'
              ? 'ring-2 ring-brand-500'
              : ''
          }`}
        >
          {messages['background.transparentTile']}
        </button>
      </PanelSection>

      <PanelSection title={messages['background.section']}>
        <div className="grid grid-cols-8 gap-1.5">
          {DEFAULT_COLOR_PALETTE.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`${messages['context.background']} ${color}`}
              aria-pressed={selected === color && !editor.snapshot.transparent}
              onClick={() => {
                setSelected(color);
                editor.setBackgroundColor(color);
              }}
              style={{ backgroundColor: color }}
              className={`h-8 rounded-md border border-line hover:scale-105 ${
                selected === color && !editor.snapshot.transparent ? 'ring-2 ring-brand-500' : ''
              }`}
            />
          ))}
        </div>
      </PanelSection>

      <Sidebar editor={editor} mode={mode} />
    </div>
  );
}
