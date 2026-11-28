import { Suspense } from 'react';
import { io } from 'next/cache';
import { FavoriteGrid } from '@/components/interactions/FavoriteGrid';
import { ProtectedPage } from '@/components/layout/ProtectedPage';
import { CreationError } from '@/features/creations/service';
import type { CreationItem } from '@/features/creations/types';
import { listFavoriteCreations } from '@/features/interactions/service';
import { getServerAuth } from '@/features/projects/server-auth';

export const metadata = { title: 'Mes favoris' };

async function FavoritesContent() {
  await io();
  const ctx = await getServerAuth();
  if (!ctx) {
    return (
      <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
        Connectez-vous pour consulter vos favoris.
      </p>
    );
  }

  let items: CreationItem[] = [];
  let errorMessage: string | null = null;
  try {
    items = await listFavoriteCreations(ctx);
  } catch (error) {
    if (!(error instanceof CreationError)) throw error;
    errorMessage = error.message;
  }

  if (errorMessage) {
    return (
      <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
        {errorMessage}
      </p>
    );
  }
  return <FavoriteGrid initialItems={items} />;
}

export default function FavoritesPage() {
  return (
    <ProtectedPage
      title="Favoris"
      description="Les créations publiques que vous avez enregistrées, visiblement uniquement par vous."
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement des favoris…</p>}>
        <FavoritesContent />
      </Suspense>
    </ProtectedPage>
  );
}
