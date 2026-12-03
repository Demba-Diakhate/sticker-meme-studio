'use client';

import { useMemo, useState } from 'react';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { useDebouncedValue } from '@/hooks/use-debounced-value.ts';
import { EMOJI_SECTIONS } from '@/lib/editor/constants.ts';
import { SHAPE_ITEMS, type ShapeKind } from '@/lib/editor/shapes.ts';
import { PanelEmpty, PanelSearch, PanelSection } from './PanelParts';

export function ElementsPanel({ editor }: { editor: EditorApi }) {
  const [query, setQuery] = useState('');
  const [color, setColor] = useState('#C9CED8');
  const debouncedQuery = useDebouncedValue(query);
  const disabled = !editor.snapshot.ready;

  const shapes = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    return needle
      ? SHAPE_ITEMS.filter((item) => item.label.toLocaleLowerCase('fr').includes(needle))
      : SHAPE_ITEMS;
  }, [debouncedQuery]);
  const emojis = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    return EMOJI_SECTIONS.map((section) => ({
      ...section,
      emojis: needle
        ? section.emojis.filter((emoji) => emoji.toLocaleLowerCase('fr').includes(needle))
        : section.emojis,
    })).filter((section) => section.emojis.length > 0);
  }, [debouncedQuery]);

  return (
    <div className="space-y-5">
      <PanelSearch label={messages['search.elements']} value={query} onChange={setQuery} />
      <label className="flex items-center justify-between gap-3 text-sm text-ink">
        {messages['shape.fill']}
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          aria-label={messages['shape.fill']}
          className="h-10 w-14 cursor-pointer rounded-md border border-line bg-surface p-1"
        />
      </label>

      {shapes.length === 0 && emojis.length === 0 ? <PanelEmpty query={debouncedQuery} /> : null}

      {shapes.length > 0 ? (
        <PanelSection title={messages['shape.section']}>
          <div className="grid grid-cols-2 gap-2">
            {shapes.map((shape) => (
              <button
                key={shape.id}
                type="button"
                disabled={disabled}
                onClick={() => editor.addShape(shape.id as ShapeKind, color)}
                className="flex min-h-16 flex-col items-start justify-center gap-2 rounded-lg border border-line bg-surface p-3 text-left text-sm font-medium text-ink hover:border-brand-500 hover:bg-surface-hover disabled:opacity-40"
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-sm border border-line"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate">{shape.label}</span>
              </button>
            ))}
          </div>
        </PanelSection>
      ) : null}

      {emojis.map((section) => (
        <PanelSection key={section.id} title={section.label}>
          <div className="grid grid-cols-5 gap-1.5">
            {section.emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={disabled}
                onClick={() => editor.addEmoji(emoji)}
                aria-label={`${messages['common.add']} ${emoji}`}
                className="grid h-11 place-items-center rounded-lg border border-line bg-surface text-xl hover:bg-surface-hover disabled:opacity-40"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PanelSection>
      ))}
    </div>
  );
}
