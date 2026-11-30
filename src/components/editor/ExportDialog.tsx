'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { Download, FileJson, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { EDITOR_LIMITS, WHATSAPP_STICKER_SIZE } from '@/lib/editor/constants';
import type { EditorApi } from '@/hooks/use-editor';
import type { EditorMode } from '@/types/editor';

type ImageFormat = 'png' | 'webp' | 'jpeg';

function download(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function ExportDialog({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [multiplier, setMultiplier] = useState(1);
  const [transparent, setTransparent] = useState(mode === 'sticker');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function handleImageExport() {
    const dataUrl = editor.exportImage({ format, multiplier, transparent });
    if (!dataUrl) {
      setMessage('Export image impossible.');
      return;
    }
    download(dataUrl, `meme-studio-${Date.now()}.${format === 'jpeg' ? 'jpg' : format}`);
    setMessage('Image téléchargée.');
  }

  function handleWhatsappExport() {
    const dataUrl = editor.exportImage({
      format: 'png',
      multiplier: 1,
      transparent: true,
      width: WHATSAPP_STICKER_SIZE,
      height: WHATSAPP_STICKER_SIZE,
    });
    if (!dataUrl) {
      setMessage('Export WhatsApp impossible.');
      return;
    }
    download(dataUrl, `sticker-whatsapp-${WHATSAPP_STICKER_SIZE}.png`);
    setMessage(`Sticker WhatsApp ${WHATSAPP_STICKER_SIZE} × ${WHATSAPP_STICKER_SIZE} téléchargé.`);
  }

  function handleJsonExport() {
    const document = editor.exportDocument();
    if (!document) {
      setMessage('Export JSON impossible.');
      return;
    }
    const json = JSON.stringify(document, null, 2);
    download(
      `data:application/json;charset=utf-8,${encodeURIComponent(json)}`,
      `projet-${Date.now()}.json`
    );
    setMessage('Projet JSON téléchargé.');
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > EDITOR_LIMITS.maxJsonLength) {
      setMessage('Fichier JSON trop volumineux.');
      return;
    }
    await editor.importDocument(await file.text());
    setMessage('Projet restauré.');
  }

  return (
    <>
      <Button aria-label="Exporter" title="Exporter" onClick={() => setOpen(true)}>
        <Download className="size-4" /> <span className="hidden sm:inline">Exporter</span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="export-title" className="text-lg font-semibold text-white">
                  Exporter le projet
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Image finale ou document Fabric réutilisable.
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                aria-label="Fermer la fenêtre d’export"
                className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-2 text-sm text-slate-200">
                  <span>Format d’image</span>
                  <select
                    value={format}
                    onChange={(event) => setFormat(event.target.value as ImageFormat)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    <option value="png">PNG</option>
                    <option value="webp">WEBP</option>
                    <option value="jpeg">JPEG</option>
                  </select>
                </label>
                <label className="space-y-2 text-sm text-slate-200">
                  <span>Résolution</span>
                  <select
                    value={multiplier}
                    onChange={(event) => setMultiplier(Number(event.target.value))}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none"
                  >
                    <option value={1}>1× — taille du canvas</option>
                    <option value={2}>2× — haute définition</option>
                    <option value={4}>4× — très haute définition</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(event) => setTransparent(event.target.checked)}
                  className="size-4 accent-violet-500"
                />
                Forcer un fond transparent à l’export
              </label>

              <div className="flex flex-wrap gap-2">
                <Button onClick={handleImageExport}>
                  <ImageIcon className="size-4" /> Télécharger l’image
                </Button>
                <Button variant="secondary" onClick={handleJsonExport}>
                  <FileJson className="size-4" /> Télécharger le JSON
                </Button>
              </div>

              {mode === 'sticker' ? (
                <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3">
                  <p className="text-sm font-semibold text-white">Partage WhatsApp</p>
                  <p className="mt-1 text-xs text-slate-300">
                    PNG transparent carré {WHATSAPP_STICKER_SIZE} × {WHATSAPP_STICKER_SIZE} px.
                  </p>
                  <Button
                    variant="secondary"
                    className="mt-3 px-3 py-2 text-xs"
                    onClick={handleWhatsappExport}
                    aria-label="Exporter pour WhatsApp"
                  >
                    <Download className="size-4" /> Exporter pour WhatsApp
                  </Button>
                </div>
              ) : null}

              <div className="border-t border-white/10 pt-4">
                <Field
                  label="Restaurer un projet JSON"
                  name="import-json"
                  type="file"
                  accept="application/json,.json"
                  onChange={(event) => void handleImport(event)}
                  hint="Le document est validé avant d’être chargé dans le canvas."
                />
              </div>

              {message ? (
                <p role="status" className="text-sm text-violet-200">
                  {message}
                </p>
              ) : null}
              {editor.snapshot.error ? (
                <p role="alert" className="text-sm text-rose-300">
                  {editor.snapshot.error}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
