'use client';

import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import type { EditorApi } from '@/hooks/use-editor';

export function ImageControls({ editor }: { editor: EditorApi }) {
  const [url, setUrl] = useState('');
  const disabled = !editor.snapshot.ready;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await editor.addImageFromFile(file);
  }

  return (
    <section aria-label="Ajouter une image" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-e1">
      <h2 className="text-sm font-semibold text-ink">Images</h2>
      <label className="block space-y-2 text-xs text-muted">
        <span>Fichier local (PNG, WEBP, JPEG — 8 Mo max.)</span>
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          onChange={(event) => void handleFile(event)}
          disabled={disabled}
          className="block w-full text-xs text-muted file:mr-2 file:rounded-lg file:border-0 file:bg-surface-active file:px-3 file:py-2 file:text-ink hover:file:bg-surface-active"
        />
      </label>
      <Field
        label="URL distante (HTTPS)"
        name="image-url"
        type="url"
        value={url}
        placeholder="https://exemple.fr/image.png"
        onChange={(event) => setUrl(event.target.value)}
      />
      <Button
        variant="secondary"
        fullWidth
        disabled={disabled || url.trim().length === 0}
        onClick={() => void editor.addImageFromUrl(url)}
      >
        <Link2 className="size-4" /> Ajouter depuis l’URL
      </Button>
      <p className="flex items-start gap-2 text-xs text-muted">
        <ImagePlus className="mt-0.5 size-4 shrink-0" />
        Les URL locales, http: et blob: sont refusées. Les fichiers sont convertis en données
        intégrées au document, jamais en URL blob persistante.
      </p>
    </section>
  );
}
