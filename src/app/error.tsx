'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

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
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md rounded-2xl border border-white/10 bg-slate-900/70 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Une erreur est survenue</h1>
        <p className="mt-3 text-sm text-slate-300">
          Veuillez réessayer. Si le problème persiste, rechargez la page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button type="button" onClick={reset}>
            Réessayer
          </Button>
        </div>
      </div>
    </main>
  );
}
