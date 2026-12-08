'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';
import {
  listImports,
  removeImport,
  saveImport,
  type StoredImport,
} from '@/features/editor/imports.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { PanelEmpty, PanelError, PanelSection } from './PanelParts';

export function UploadPanel({
  editor,
  onNotice,
}: {
  editor: EditorApi;
  onNotice: (message: string) => void;
}) {
  const [items, setItems] = useState<StoredImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    listImports()
      .then((next) => {
        if (active) setItems(next);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    try {
      let next: StoredImport[] = [];
      for (const file of files) {
        // Décodage réel avant mise en cache : un fichier renommé en .png
        // mais illisible est refusé avec le message prévu par la spec.
        try {
          const bitmap = await createImageBitmap(file);
          bitmap.close();
        } catch {
          onNotice(messages['error.invalidImage']);
          return;
        }
        next = await saveImport(file);
        await editor.addImageFromFile(file);
      }
      setItems(next);
      if (next.length >= 50) onNotice(messages['import.limit']);
    } catch (cause) {
      onNotice(cause instanceof Error ? cause.message : messages['error.invalidImage']);
    }
  }

  async function handleRemove(id: string) {
    try {
      setItems(await removeImport(id));
    } catch {
      setError(true);
    }
  }

  return (
    <div className="space-y-5">
      <input
        ref={inputRef}
        data-testid="upload-input"
        id="panel-upload-input"
        type="file"
        accept="image/png,image/webp,image/jpeg"
        multiple
        className="sr-only"
        onChange={(event) => void handleFiles(event)}
      />
      <Button
        fullWidth
        className="h-11"
        disabled={!editor.snapshot.ready}
        onClick={() => inputRef.current?.click()}
      >
        <Upload aria-hidden="true" className="h-4 w-4" />
        {messages['upload.button']}
      </Button>
      <label className="block sm:hidden">
        <span className="sr-only">{messages['file.new']}</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          aria-label={messages['upload.camera']}
          className="block w-full text-sm text-muted file:mr-2 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-ink"
          onChange={(event) => void handleFiles(event)}
        />
        <span className="mt-1 flex items-center gap-2 text-xs text-muted">
          <Camera aria-hidden="true" className="h-3.5 w-3.5" />
          {messages['upload.camera']}
        </span>
      </label>
      <p className="text-sm text-muted">{messages['upload.hintLocal']}</p>
      <p className="text-sm text-muted">{messages['upload.hintPaste']}</p>

      {error ? (
        <PanelError
          onRetry={() => {
            setLoading(true);
            setError(false);
            listImports()
              .then(setItems)
              .catch(() => setError(true))
              .finally(() => setLoading(false));
          }}
        />
      ) : null}
      {!error && loading ? (
        <p role="status" className="text-sm text-muted">
          {messages['common.loading']}
        </p>
      ) : null}

      <PanelSection title={messages['import.images']}>
        {!error && !loading && items.length === 0 ? (
          <PanelEmpty empty={messages['import.empty']} />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-line bg-surface p-2">
                <div className="aspect-square overflow-hidden rounded-md bg-surface-hover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.dataUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="mt-1 truncate text-2xs text-muted" title={item.name}>
                  {item.name}
                </p>
                <div className="mt-1 flex gap-1">
                  <Button
                    variant="ghost"
                    className="h-8 flex-1 px-1 text-2xs"
                    onClick={() => void editor.addImageFromDataUrl(item.dataUrl)}
                  >
                    {messages['import.addToPage']}
                  </Button>
                  <Button
                    variant="ghost"
                    className="h-8 px-1 text-2xs"
                    aria-label={`${messages['import.remove']} ${item.name}`}
                    onClick={() => void handleRemove(item.id)}
                  >
                    {messages['common.delete']}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </PanelSection>
    </div>
  );
}
