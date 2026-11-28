'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { ReportStatus } from '@/types/database';

type Decision = Exclude<ReportStatus, 'pending'>;

export function ReportDecisionForm({
  reportId,
  status,
}: {
  reportId: string;
  status: ReportStatus;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<Decision>('resolved');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (status !== 'pending') {
    return <p className="text-xs text-slate-400">Décision : {status === 'resolved' ? 'traité' : 'rejeté'}</p>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: decision, note }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setMessage(body?.error ?? 'Décision impossible.');
        return;
      }
      router.refresh();
    } catch {
      setMessage('Décision impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-2">
      <select
        value={decision}
        onChange={(event) => setDecision(event.target.value as Decision)}
        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
        aria-label="Décision"
      >
        <option value="resolved">Traiter le signalement</option>
        <option value="dismissed">Rejeter le signalement</option>
      </select>
      <input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={500}
        placeholder="Note de modération"
        className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white"
      />
      <Button type="submit" disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer la décision'}
      </Button>
      {message ? <p className="text-xs text-rose-200">{message}</p> : null}
    </form>
  );
}
