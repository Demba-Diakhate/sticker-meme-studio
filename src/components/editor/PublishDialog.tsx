'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Share2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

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

    return () => window.removeEventListener('keydown', onKeyDown);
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
    <>
      <Button aria-label="Publier" title="Publier" onClick={() => setOpen(true)}>
        <Share2 className="size-4" /> <span className="hidden sm:inline">Publier</span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-dialog-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="publish-dialog-title" className="text-lg font-semibold text-white">
                  Publier la création
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  L’image est validée sur le serveur avant d’être rendue publique.
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                aria-label="Fermer la fenêtre de publication"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <Field
                label="Titre public"
                name="publish-title"
                value={title}
                maxLength={150}
                onChange={(event) => setTitle(event.target.value)}
                hint="150 caractères maximum."
              />

              <label className="block space-y-2">
                <span className="block text-sm font-medium text-slate-200">Description</span>
                <textarea
                  value={description}
                  maxLength={500}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-2 text-sm text-slate-200">
                  <span>Catégorie</span>
                  <select
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    <option value="">Aucune catégorie</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-2 text-sm text-slate-200">
                  <span>Format</span>
                  <select
                    value={mode === 'sticker' ? 'png' : format}
                    disabled={mode === 'sticker'}
                    onChange={(event) => setFormat(event.target.value as ImageFormat)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none disabled:opacity-60"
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
                <p className="text-xs text-slate-400">
                  Le sticker est publié en PNG carré transparent pour préserver la transparence.
                </p>
              ) : null}

              <Button onClick={() => void handlePublish()} disabled={busy || !title.trim()}>
                <Share2 className="size-4" /> {busy ? 'Publication…' : 'Publier'}
              </Button>

              {message ? (
                <p role="status" aria-live="polite" className="text-sm text-violet-200">
                  {message}
                </p>
              ) : null}
              {publishedId ? (
                <Link
                  href={`/share/${publishedId}`}
                  className="inline-flex text-sm font-semibold text-violet-300 hover:text-violet-200"
                >
                  Voir la page de partage
                </Link>
              ) : null}
              {snapshot.error ? (
                <p role="alert" className="text-sm text-rose-300">
                  {snapshot.error}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
