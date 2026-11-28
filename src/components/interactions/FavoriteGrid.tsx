'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { CreationCard } from '@/components/library/CreationCard';
import { Button } from '@/components/ui/Button';
import type { CreationItem } from '@/features/creations/types';

export function FavoriteGrid({ initialItems }: { initialItems: CreationItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function remove(creationId: string) {
    if (busyId) return;
    setBusyId(creationId);
    setMessage(null);
    try {
      const response = await fetch(`/api/creations/${encodeURIComponent(creationId)}/favorite`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        setMessage('Retrait impossible.');
        return;
      }
      setItems((current) => current.filter((item) => item.id !== creationId));
    } catch {
      setMessage('Retrait impossible.');
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-sm text-slate-300">
        Vous n’avez pas encore ajouté de favori.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="relative">
            <CreationCard creation={item} />
            <Button
              variant="secondary"
              className="absolute right-3 top-3 min-h-9 px-3 py-1.5 text-xs"
              onClick={() => void remove(item.id)}
              disabled={busyId === item.id}
              aria-label={`Retirer ${item.title} des favoris`}
            >
              <Star className="size-3 fill-current" aria-hidden /> Retirer
            </Button>
          </div>
        ))}
      </div>
      {message ? (
        <p role="status" aria-live="polite" className="text-sm text-rose-200">
          {message}
        </p>
      ) : null}
    </div>
  );
}
