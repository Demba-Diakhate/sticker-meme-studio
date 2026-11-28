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
    <section aria-label="Ajouter une image" className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <h2 className="text-sm font-semibold text-white">Images</h2>
      <label className="block space-y-2 text-xs text-slate-300">
        <span>Fichier local (PNG, WEBP, JPEG — 8 Mo max.)</span>
        <input
          type="file"
          accept="image/png,image/webp,image/jpeg"
          onChange={(event) => void handleFile(event)}
          disabled={disabled}
          className="block w-full text-xs text-slate-300 file:mr-2 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-slate-100 hover:file:bg-white/15"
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
      <p className="flex items-start gap-2 text-xs text-slate-400">
        <ImagePlus className="mt-0.5 size-4 shrink-0" />
        Les URL locales, http: et blob: sont refusées. Les fichiers sont convertis en données
        intégrées au document, jamais en URL blob persistante.
      </p>
    </section>
  );
}
