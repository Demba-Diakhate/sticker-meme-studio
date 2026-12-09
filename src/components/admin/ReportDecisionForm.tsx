'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';
import type { ReportStatus } from '@/types/database';

type Decision = Exclude<ReportStatus, 'pending'>;

const SELECT_CLASS =
  'min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30';

export function ReportDecisionForm({
  reportId,
  status,
}: {
  reportId: string;
  status: ReportStatus;
}) {
  const router = useRouter();
  const decisionId = useId();
  const noteId = useId();
  const [decision, setDecision] = useState<Decision>('resolved');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (status !== 'pending') {
    return (
      <p className="text-sm font-medium text-muted">
        {status === 'resolved'
          ? messages['admin.decision.doneResolved']
          : messages['admin.decision.doneDismissed']}
      </p>
    );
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
        setMessage(body?.error ?? messages['admin.decision.impossible']);
        return;
      }
      router.refresh();
    } catch {
      setMessage(messages['admin.decision.impossible']);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <fieldset className="space-y-3">
        <legend className="sr-only">{messages['admin.decision.label']}</legend>
        <div className="space-y-1">
          <label htmlFor={decisionId} className="block text-sm font-medium text-ink">
            {messages['admin.decision.label']}
          </label>
          <select
            id={decisionId}
            value={decision}
            onChange={(event) => setDecision(event.target.value as Decision)}
            className={SELECT_CLASS}
            aria-label={messages['admin.decision.label']}
          >
            <option value="resolved">{messages['admin.decision.resolve']}</option>
            <option value="dismissed">{messages['admin.decision.dismiss']}</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={noteId} className="sr-only">
            {messages['admin.decision.notePlaceholder']}
          </label>
          <input
            id={noteId}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder={messages['admin.decision.notePlaceholder']}
            className={SELECT_CLASS}
          />
        </div>
        <Button type="submit" disabled={busy} loading={busy}>
          {busy ? messages['admin.decision.saving'] : messages['admin.decision.submit']}
        </Button>
        {message ? (
          <Alert variant="danger" className="px-3 py-2 text-xs">
            {message}
          </Alert>
        ) : null}
      </fieldset>
    </form>
  );
}
