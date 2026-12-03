'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { Download, FileJson, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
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

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30';

export function ExportDialog({ editor, mode }: { editor: EditorApi; mode: EditorMode }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [multiplier, setMultiplier] = useState(1);
  const [transparent, setTransparent] = useState(mode === 'sticker');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const openExport = () => setOpen(true);
    window.addEventListener('editor:export', openExport);
    return () => window.removeEventListener('editor:export', openExport);
  }, []);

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
    download(`data:application/json;charset=utf-8,${encodeURIComponent(json)}`, `projet-${Date.now()}.json`);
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
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Exporter le projet"
      description="Image finale ou document Fabric réutilisable."
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Format d’image</span>
            <select
              value={format}
              onChange={(event) => setFormat(event.target.value as ImageFormat)}
              className={SELECT_CLASS}
            >
              <option value="png">PNG</option>
              <option value="webp">WEBP</option>
              <option value="jpeg">JPEG</option>
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium text-ink">
            <span>Résolution</span>
            <select
              value={multiplier}
              onChange={(event) => setMultiplier(Number(event.target.value))}
              className={SELECT_CLASS}
            >
              <option value={1}>1× — taille du canvas</option>
              <option value={2}>2× — haute définition</option>
              <option value={4}>4× — très haute définition</option>
            </select>
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={transparent}
            onChange={(event) => setTransparent(event.target.checked)}
            className="size-4 accent-[var(--brand-600)]"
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
          <div className="rounded-md border border-line bg-surface-hover p-3">
            <p className="text-sm font-semibold text-ink">Partage WhatsApp</p>
            <p className="mt-1 text-xs text-muted">
              PNG transparent carré {WHATSAPP_STICKER_SIZE} × {WHATSAPP_STICKER_SIZE} px.
            </p>
            <Button
              variant="secondary"
              className="mt-3 h-9 px-3 text-xs"
              onClick={handleWhatsappExport}
              aria-label="Exporter pour WhatsApp"
            >
              <Download className="size-4" /> Exporter pour WhatsApp
            </Button>
          </div>
        ) : null}

        <div className="border-t border-line pt-4">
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
          <p role="status" className="text-sm text-muted">
            {message}
          </p>
        ) : null}
        {editor.snapshot.error ? (
          <p role="alert" className="text-sm text-danger">
            {editor.snapshot.error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
