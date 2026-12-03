import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { CreationDetail } from '@/components/library/CreationDetail';
import { getViewerInteractions } from '@/features/interactions/service';
import { loadDetailCreation } from '@/features/library/detail';
import { getServerAuth } from '@/features/projects/server-auth';
import type { ViewerInteractions } from '@/features/interactions/types';
import type { CreationItem } from '@/features/library/types';
import { isSlug } from '@/features/library/validation';
import { SITE_NAME } from '@/config/site.ts';

type Props = { params: Promise<{ slug: string }> };

// Le statut 404 doit être décidé avant le flux : cette page bloque volontairement.
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) notFound();

  let creation;
  try {
    creation = await loadDetailCreation(slug, 'sticker');
  } catch {
    return { title: 'Sticker' };
  }

  if (!creation) notFound();
  return {
    title: creation.title,
    description:
      creation.description ?? `Sticker publié : ${creation.title} sur ${SITE_NAME}.`,
  };
}

export default async function StickerDetailPage({ params }: Props) {
  const { slug } = await params;
  // La vérification doit précéder le flux pour renvoyer un vrai statut 404.
  await connection();

  if (!isSlug(slug)) notFound();

  let creation: CreationItem | null = null;
  let loadError = false;
  try {
    creation = await loadDetailCreation(slug, 'sticker');
  } catch {
    loadError = true;
  }

  if (!creation && !loadError) notFound();

  const ctx = creation ? await getServerAuth() : null;
  let viewer: ViewerInteractions = { liked: false, favorited: false };
  if (creation) {
    try {
      viewer = await getViewerInteractions(ctx, creation.id);
    } catch {
      // L'état d'interaction ne doit jamais empêcher l'affichage public.
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-16 sm:px-6">
      {loadError ? (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Cette création est momentanément indisponible.
        </p>
      ) : (
        <CreationDetail
          creation={creation as CreationItem}
          viewer={viewer}
          authenticated={Boolean(ctx)}
          loginHref={`/login?returnTo=${encodeURIComponent(`/sticker/${slug}`)}`}
        />
      )}
    </main>
  );
}
