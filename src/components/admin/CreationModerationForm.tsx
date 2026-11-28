'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { MODERATION_ACTIONS, type ModerationAction } from '@/features/moderation/validation';
import type { ModerationStatus } from '@/types/database';

const LABELS: Record<ModerationAction, string> = {
  hide: 'Masquer',
  remove: 'Retirer du contenu interdit',
  restore: 'Restaurer',
};

export function CreationModerationForm({
  creationId,
  status,
}: {
  creationId: string;
  status: ModerationStatus;
}) {
  const router = useRouter();
  const [action, setAction] = useState<ModerationAction>('hide');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !reason.trim()) return;
    if (action === 'remove' && !window.confirm('Retirer définitivement cette création publique ?')) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/creations/${encodeURIComponent(creationId)}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setMessage(body?.error ?? 'Modération impossible.');
        return;
      }
      setReason('');
      router.refresh();
    } catch {
      setMessage('Modération impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-2">
      <p className="text-xs text-slate-400">Statut actuel : {status}</p>
      <select
        value={action}
        onChange={(event) => setAction(event.target.value as ModerationAction)}
        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
        aria-label="Action de modération"
      >
        {MODERATION_ACTIONS.map((value) => (
          <option key={value} value={value}>
            {LABELS[value]}
          </option>
        ))}
      </select>
      <input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={500}
        required
        placeholder="Raison de la modération (obligatoire)"
        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
      />
      <Button type="submit" disabled={busy || !reason.trim()}>
        {busy ? 'Enregistrement…' : 'Appliquer'}
      </Button>
      {message ? <p className="text-xs text-rose-200">{message}</p> : null}
    </form>
  );
}
