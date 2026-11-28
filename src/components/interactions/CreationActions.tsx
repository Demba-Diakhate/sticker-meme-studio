'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Flag, Heart, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { REPORT_REASONS } from '@/features/moderation/validation';
import type { ReportReason } from '@/types/database';

type Props = {
  creationId: string;
  authenticated: boolean;
  loginHref: string;
  initialLiked: boolean;
  initialFavorited: boolean;
  initialLikesCount: number;
};

async function responseMessage(response: Response, fallback: string): Promise<string> {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? fallback;
}

export function CreationActions({
  creationId,
  authenticated,
  loginHref,
  initialLiked,
  initialFavorited,
  initialLikesCount,
}: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('inappropriate');
  const [description, setDescription] = useState('');

  async function toggle(kind: 'like' | 'favorite', active: boolean) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/creations/${encodeURIComponent(creationId)}/${kind}`, {
        method: active ? 'POST' : 'DELETE',
      });
      if (!response.ok) {
        setMessage(await responseMessage(response, 'Action impossible.'));
        return;
      }
      const body = (await response.json()) as {
        liked?: boolean;
        likesCount?: number;
        favorited?: boolean;
      };
      if (kind === 'like') {
        setLiked(body.liked === true);
        if (typeof body.likesCount === 'number') setLikesCount(body.likesCount);
      } else {
        setFavorited(body.favorited === true);
      }
    } catch {
      setMessage('Action impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creationId, reason, description }),
      });
      if (!response.ok) {
        setMessage(await responseMessage(response, 'Signalement impossible.'));
        return;
      }
      setReportOpen(false);
      setDescription('');
      setMessage('Signalement transmis à la modération.');
    } catch {
      setMessage('Signalement impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="text-lg font-semibold text-white">Interactions</h2>

      {authenticated ? (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={liked ? 'primary' : 'secondary'}
              onClick={() => void toggle('like', !liked)}
              disabled={busy}
              aria-pressed={liked}
            >
              <Heart className={liked ? 'size-4 fill-current' : 'size-4'} aria-hidden /> J’aime ·{' '}
              {likesCount}
            </Button>
            <Button
              variant={favorited ? 'primary' : 'secondary'}
              onClick={() => void toggle('favorite', !favorited)}
              disabled={busy}
              aria-pressed={favorited}
            >
              <Star className={favorited ? 'size-4 fill-current' : 'size-4'} aria-hidden />{' '}
              {favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            </Button>
            <Button variant="ghost" onClick={() => setReportOpen((open) => !open)} disabled={busy}>
              <Flag className="size-4" aria-hidden /> Signaler
            </Button>
          </div>

          {reportOpen ? (
            <form onSubmit={(event) => void submitReport(event)} className="space-y-3">
              <label className="block text-xs text-slate-300">
                Motif
                <select
                  value={reason}
                  onChange={(event) => setReason(event.target.value as ReportReason)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  {REPORT_REASONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs text-slate-300">
                Précision (facultative)
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={500}
                  rows={3}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
              <Button type="submit" disabled={busy}>
                Envoyer le signalement
              </Button>
            </form>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-slate-300">
          <Link href={loginHref} className="font-semibold text-violet-300 hover:text-violet-200">
            Connectez-vous
          </Link>{' '}
          pour aimer, enregistrer ou signaler cette création.
        </p>
      )}

      {message ? (
        <p role="status" aria-live="polite" className="text-sm text-violet-200">
          {message}
        </p>
      ) : null}
    </section>
  );
}
