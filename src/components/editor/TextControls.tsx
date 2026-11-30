'use client';

import { useState } from 'react';
import { Type } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { EMOJI_CHOICES } from '@/lib/editor/constants';
import type { EditorApi } from '@/hooks/use-editor';

export function TextControls({ editor }: { editor: EditorApi }) {
  const [value, setValue] = useState('');
  const disabled = !editor.snapshot.ready;

  return (
    <section aria-label="Ajouter du texte" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-e1">
      <h2 className="text-sm font-semibold text-ink">Texte et emojis</h2>
      <Field
        label="Nouveau texte"
        name="new-text"
        value={value}
        maxLength={500}
        placeholder="Votre texte"
        onChange={(event) => setValue(event.target.value)}
      />
      <Button
        variant="secondary"
        fullWidth
        disabled={disabled || value.trim().length === 0}
        onClick={() => {
          editor.addText(value);
          setValue('');
        }}
      >
        <Type className="size-4" /> Ajouter le texte
      </Button>
      <div>
        <p className="mb-2 text-xs text-muted">Emojis rapides</p>
        <div className="flex flex-wrap gap-1.5">
          {EMOJI_CHOICES.map((emoji) => (
            <button
              key={emoji}
              type="button"
              disabled={disabled}
              onClick={() => editor.addEmoji(emoji)}
              aria-label={`Ajouter l’emoji ${emoji}`}
              className="rounded-lg border border-line bg-surface-hover px-2 py-1 text-base transition hover:bg-surface-active disabled:opacity-50"
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
