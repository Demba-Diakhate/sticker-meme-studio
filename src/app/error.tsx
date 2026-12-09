'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-brand-50 to-app px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-e2">
        <h1 className="text-2xl font-bold text-ink">{messages['errorBoundary.title']}</h1>
        <p className="mt-3 text-md leading-relaxed text-muted">
          {messages['errorBoundary.description']}
        </p>
        <div className="mt-6 flex justify-center">
          <Button type="button" onClick={reset}>
            {messages['errorBoundary.retry']}
          </Button>
        </div>
      </div>
    </main>
  );
}
