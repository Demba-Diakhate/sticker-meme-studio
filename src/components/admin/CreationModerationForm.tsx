'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { messages, message, type MessageKey } from '@/config/messages.fr.ts';
import { MODERATION_ACTIONS, type ModerationAction } from '@/features/moderation/validation';
import type { ModerationStatus } from '@/types/database';

const SELECT_CLASS =
  'min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30';

const ACTION_LABEL_KEYS: Record<ModerationAction, MessageKey> = {
  hide: 'admin.action.hide',
  remove: 'admin.action.remove',
  restore: 'admin.action.restore',
};

export function CreationModerationForm({
  creationId,
  status,
}: {
  creationId: string;
  status: ModerationStatus;
}) {
  const router = useRouter();
  const actionId = useId();
  const reasonId = useId();
  const [action, setAction] = useState<ModerationAction>('hide');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [messageText, setMessageText] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !reason.trim()) return;
    if (action === 'remove' && !window.confirm(messages['admin.moderation.confirmRemove'])) {
      return;
    }
    setBusy(true);
    setMessageText(null);
    try {
      const response = await fetch(`/api/admin/creations/${encodeURIComponent(creationId)}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setMessageText(body?.error ?? messages['admin.moderation.impossible']);
        return;
      }
      setReason('');
      router.refresh();
    } catch {
      setMessageText(messages['admin.moderation.impossible']);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <fieldset className="space-y-3">
        <legend className="sr-only">{messages['admin.moderation.actionLabel']}</legend>
        <p className="text-sm font-medium text-muted">
          {message('admin.moderation.currentStatus', { status })}
        </p>
        <div className="space-y-1">
          <label htmlFor={actionId} className="block text-sm font-medium text-ink">
            {messages['admin.moderation.actionLabel']}
          </label>
          <select
            id={actionId}
            value={action}
            onChange={(event) => setAction(event.target.value as ModerationAction)}
            className={SELECT_CLASS}
            aria-label={messages['admin.moderation.actionLabel']}
          >
            {MODERATION_ACTIONS.map((value) => (
              <option key={value} value={value}>
                {messages[ACTION_LABEL_KEYS[value]]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={reasonId} className="sr-only">
            {messages['admin.moderation.reasonPlaceholder']}
          </label>
          <input
            id={reasonId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            required
            placeholder={messages['admin.moderation.reasonPlaceholder']}
            className={SELECT_CLASS}
          />
        </div>
        <Button type="submit" disabled={busy || !reason.trim()} loading={busy}>
          {busy ? messages['admin.decision.saving'] : messages['admin.moderation.submit']}
        </Button>
        {messageText ? (
          <Alert variant="danger" className="px-3 py-2 text-xs">
            {messageText}
          </Alert>
        ) : null}
      </fieldset>
    </form>
  );
}
