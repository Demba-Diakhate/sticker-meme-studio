'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

type ImageFormat = 'png' | 'webp' | 'jpeg';
type CategoryOption = { id: string; name: string };

function errorMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const error = (data as { error?: unknown }).error;
  return typeof error === 'string' ? error : null;
}

function extension(format: ImageFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

function mimeType(format: ImageFormat): string {
  return `image/${format}`;
}

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30 disabled:opacity-60';

export function PublishDialog({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(mode === 'meme' ? 'Mon meme publié' : 'Mon sticker publié');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<ImageFormat>('png');
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const { exportImage, snapshot } = editor;

  useEffect(() => {
    const openPublish = () => setOpen(true);
    window.addEventListener('editor:publish', openPublish);
    return () => window.removeEventListener('editor:publish', openPublish);
  }, []);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      try {
        const response = await fetch(`/api/categories?type=${mode}`);
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) return;
        const items = (data as { categories?: Array<{ id: string; name: string }> }).categories;
        setCategories(Array.isArray(items) ? items.map((item) => ({ id: item.id, name: item.name })) : []);
      } catch {
        setCategories([]);
      }
    })();
  }, [mode, open]);

  async function handlePublish() {
    if (busy) return;
    if (!snapshot.ready) {
      setMessage('Le canvas n’est pas prêt.');
      return;
    }

    const selectedFormat: ImageFormat = mode === 'sticker' ? 'png' : format;
    const dataUrl = exportImage({
      format: selectedFormat,
      multiplier: 1,
      transparent: mode === 'sticker',
    });
    if (!dataUrl) {
      setMessage('Export de l’image impossible.');
      return;
    }

    setBusy(true);
    setMessage(null);
    setPublishedId(null);
    let uploadId: string | null = null;

    try {
      const blobResponse = await fetch(dataUrl);
      const blob = await blobResponse.blob();
      if (blob.size === 0 || blob.size > 5 * 1024 * 1024) {
        setMessage('Image trop volumineuse pour la publication (5 Mo maximum).');
        return;
      }

      const form = new FormData();
      form.append(
        'file',
        new File([blob], `creation.${extension(selectedFormat)}`, { type: mimeType(selectedFormat) })
      );
      form.append('type', mode);

      const uploadResponse = await fetch('/api/uploads', { method: 'POST', body: form });
      const uploadData: unknown = await uploadResponse.json().catch(() => null);
      if (!uploadResponse.ok) {
        setMessage(errorMessage(uploadData) ?? 'Upload impossible.');
        return;
      }
      uploadId = (uploadData as { upload: { id: string } }).upload.id;

      const params = new URLSearchParams(window.location.search);
      const projectId = params.get('project') ?? params.get('p');
      const publishResponse = await fetch('/api/creations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          type: mode,
          uploadId,
          projectId,
          categoryId: categoryId || null,
        }),
      });
      const publishData: unknown = await publishResponse.json().catch(() => null);
      if (!publishResponse.ok) {
        await fetch(`/api/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' }).catch(
          () => undefined
        );
        setMessage(errorMessage(publishData) ?? 'Publication impossible.');
        return;
      }

      const creation = (publishData as { creation: { id: string } }).creation;
      setPublishedId(creation.id);
      setMessage('Création publiée : elle est visible immédiatement dans la bibliothèque.');
    } catch {
      if (uploadId) {
        await fetch(`/api/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' }).catch(
          () => undefined
        );
      }
      setMessage('Publication impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Publier la création"
      description="L’image est validée sur le serveur avant d’être rendue publique."
      footer={
        <Button onClick={() => void handlePublish()} disabled={busy || !title.trim()} loading={busy}>
          <Share2 className="size-4" /> Publier
        </Button>
      }
    >
      <div className="space-y-4">
        <Field
          label="Titre public"
          name="publish-title"
          value={title}
          maxLength={150}
          onChange={(event) => setTitle(event.target.value)}
          hint="150 caractères maximum."
        />

        <label className="block space-y-2">
          <span className="block text-sm font-medium text-ink">Description</span>
          <textarea
            value={description}
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Catégorie</span>
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className={SELECT_CLASS}
            >
              <option value="">Aucune catégorie</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Format</span>
            <select
              value={mode === 'sticker' ? 'png' : format}
              disabled={mode === 'sticker'}
              onChange={(event) => setFormat(event.target.value as ImageFormat)}
              className={SELECT_CLASS}
            >
              <option value="png">PNG</option>
              <option value="webp" disabled={mode === 'sticker'}>
                WEBP
              </option>
              <option value="jpeg" disabled={mode === 'sticker'}>
                JPEG
              </option>
            </select>
          </label>
        </div>

        {mode === 'sticker' ? (
          <p className="text-xs text-muted">
            Le sticker est publié en PNG carré transparent pour préserver la transparence.
          </p>
        ) : null}

        {message ? (
          <p role="status" aria-live="polite" className="text-sm text-muted">
            {message}
          </p>
        ) : null}
        {publishedId ? (
          <Link href={`/share/${publishedId}`} className="inline-flex text-sm font-semibold text-brand-700 hover:text-brand-600">
            Voir la page de partage
          </Link>
        ) : null}
        {snapshot.error ? (
          <p role="alert" className="text-sm text-danger">
            {snapshot.error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
