'use client';

import { useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type Props = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  fileFormat: string;
  shareUrl: string;
};

function encoded(text: string): string {
  return encodeURIComponent(text);
}

export function ShareActions({ id, slug, title, description, fileFormat, shareUrl }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const text = description ?? title;
  const whatsapp = `https://wa.me/?text=${encoded(`${title} — ${shareUrl}`)}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encoded(shareUrl)}`;
  const x = `https://twitter.com/intent/tweet?text=${encoded(title)}&url=${encoded(shareUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage('Lien copié dans le presse-papiers.');
    } catch {
      setMessage('Copie impossible : sélectionnez le lien manuellement.');
    }
  }

  async function nativeShare() {
    if (!navigator.share) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title, text, url: shareUrl });
      setMessage('Partage envoyé.');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage('Partage impossible : vous pouvez copier le lien.');
    }
  }

  async function downloadCreation() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/creations/${encodeURIComponent(id)}/download`, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
      });
      if (!response.ok) {
        setMessage('Téléchargement impossible.');
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `${slug}.${fileFormat}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setMessage('Fichier téléchargé.');
    } catch {
      setMessage('Téléchargement impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div>
        <h2 className="text-lg font-semibold text-white">Partager cette création</h2>
        <p className="mt-1 text-xs text-slate-400">
          Copiez le lien ou utilisez WhatsApp, Facebook et X. Aucune publication directe n’est
          effectuée depuis ce site.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void copyLink()}>
          <Copy className="size-4" /> Copier le lien
        </Button>
        <Button variant="secondary" onClick={() => void nativeShare()}>
          <Share2 className="size-4" /> Partager
        </Button>
        <Button variant="secondary" onClick={() => void downloadCreation()} disabled={busy}>
          <Download className="size-4" /> {busy ? 'Téléchargement…' : 'Télécharger'}
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 text-sm text-violet-200">
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="hover:text-violet-100">
          WhatsApp
        </a>
        <a href={facebook} target="_blank" rel="noopener noreferrer" className="hover:text-violet-100">
          Facebook
        </a>
        <a href={x} target="_blank" rel="noopener noreferrer" className="hover:text-violet-100">
          X
        </a>
      </div>

      <p className="break-all rounded-xl bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
        {shareUrl}
      </p>

      {message ? (
        <p role="status" aria-live="polite" className="text-sm text-violet-200">
          {message}
        </p>
      ) : null}
    </section>
  );
}
