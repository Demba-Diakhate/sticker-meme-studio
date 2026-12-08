'use client';

import { Search } from 'lucide-react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';

export function PanelSearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && value) {
      event.stopPropagation();
      onChange('');
    }
  }

  return (
    <Field
      label={label}
      data-testid="panel-search"
      name={`panel-search-${label}`}
      value={value}
      icon={<Search aria-hidden="true" className="h-4 w-4" />}
      placeholder={label}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      className="mb-3"
    />
  );
}

export function PanelSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PanelError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-danger/40 p-3" role="alert">
      <p className="text-sm text-danger">{messages['panel.error']}</p>
      <Button variant="secondary" className="mt-2" onClick={onRetry}>
        {messages['common.retry']}
      </Button>
    </div>
  );
}

export function PanelEmpty({
  query,
  empty = messages['panel.empty'],
}: {
  query?: string;
  empty?: string;
}) {
  return (
    <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">
      {query ? messages['panel.noResults'].replace('{query}', query) : empty}
    </p>
  );
}
