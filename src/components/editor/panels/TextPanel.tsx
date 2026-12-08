'use client';

import { useMemo, useState } from 'react';
import { Plus, Type } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextControls } from '@/components/editor/TextControls';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { useDebouncedValue } from '@/hooks/use-debounced-value.ts';
import { DEFAULT_TEXT_STYLES, MEME_TEXT_STYLES } from '@/lib/editor/constants.ts';
import type { StyledTextPreset } from '@/types/editor';
import { PanelEmpty, PanelSearch, PanelSection } from './PanelParts';

export function TextPanel({ editor }: { editor: EditorApi }) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query);
  const disabled = !editor.snapshot.ready;

  const defaults = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    return needle
      ? DEFAULT_TEXT_STYLES.filter((style) =>
          style.label.toLocaleLowerCase('fr').includes(needle)
        )
      : DEFAULT_TEXT_STYLES;
  }, [debouncedQuery]);
  const memeStyles = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    return needle
      ? MEME_TEXT_STYLES.filter((style) =>
          style.label.toLocaleLowerCase('fr').includes(needle)
        )
      : MEME_TEXT_STYLES;
  }, [debouncedQuery]);

  function addDefault(preset: (typeof DEFAULT_TEXT_STYLES)[number]) {
    editor.addStyledText({
      id: preset.id,
      label: preset.label,
      fontFamily: preset.fontFamily,
      fontSize: preset.fontSize,
      fontWeight: preset.fontWeight,
      fill: '#111111',
    });
  }

  function addMeme(preset: StyledTextPreset) {
    editor.addStyledText(preset);
  }

  return (
    <div className="space-y-5">
      <PanelSearch label={messages['search.text']} value={query} onChange={setQuery} />
      <Button
        fullWidth
        data-testid="text-add-button"
        disabled={disabled}
        className="h-11"
        onClick={() =>
          editor.addStyledText({
            id: 'body',
            label: messages['text.style.body'],
            fontFamily: 'Arial',
            fontSize: 20,
            fontWeight: 'normal',
            fill: '#111111',
          })
        }
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        {messages['text.add']}
      </Button>

      {defaults.length === 0 && memeStyles.length === 0 ? (
        <PanelEmpty query={debouncedQuery} empty={messages['text.empty']} />
      ) : null}

      {defaults.length > 0 ? (
        <PanelSection title={messages['text.defaultStyles']}>
          <div className="space-y-2">
            {defaults.map((style) => (
              <button
                key={style.id}
                type="button"
                disabled={disabled}
                onClick={() => addDefault(style)}
                className="flex h-16 w-full items-center rounded-lg bg-surface-hover px-4 text-left text-ink hover:bg-surface-active disabled:opacity-40"
              >
                <Type aria-hidden="true" className="mr-3 h-4 w-4 text-muted" />
                <span style={{ fontFamily: style.fontFamily, fontSize: style.fontSize / 3 }}>
                  {style.label}
                </span>
              </button>
            ))}
          </div>
        </PanelSection>
      ) : null}

      {memeStyles.length > 0 ? (
        <PanelSection title={messages['text.memeStyles']}>
          <div className="grid grid-cols-2 gap-2">
            {memeStyles.map((style, styleIndex) => (
              <button
                key={style.id}
                data-testid={`meme-style-${styleIndex + 1}`}
                type="button"
                disabled={disabled}
                onClick={() => addMeme(style)}
                aria-label={`${messages['common.add']} ${style.label}`}
                className="flex h-16 flex-col items-center justify-center rounded-lg bg-surface-hover px-2 text-center hover:bg-surface-active disabled:opacity-40"
              >
                <span className="flex max-w-full items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full border border-line"
                    style={{ backgroundColor: style.fill }}
                  />
                  <span
                    className="truncate text-ink"
                    style={{
                      fontFamily: style.fontFamily,
                      fontSize: Math.min(22, style.fontSize / 4),
                      fontWeight: style.fontWeight ?? 'normal',
                      fontStyle: style.fontStyle ?? 'normal',
                    }}
                  >
                    {messages['common.name']}
                  </span>
                </span>
                <span className="mt-1 text-2xs text-muted">{style.label}</span>
              </button>
            ))}
          </div>
        </PanelSection>
      ) : null}

      <div className="border-t border-line pt-4">
        <TextControls editor={editor} />
      </div>
    </div>
  );
}
