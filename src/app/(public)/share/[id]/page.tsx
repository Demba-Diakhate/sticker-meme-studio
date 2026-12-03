import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import Link from 'next/link';
import { CreationActions } from '@/components/interactions/CreationActions';
import { ShareActions } from '@/components/sharing/ShareActions';
import { loadShareCreation } from '@/features/creations/detail';
import type { CreationItem } from '@/features/creations/types';
import { isUuid } from '@/features/creations/validation';
import { getViewerInteractions } from '@/features/interactions/service';
import type { ViewerInteractions } from '@/features/interactions/types';
import { getServerAuth } from '@/features/projects/server-auth';
import { SITE_NAME } from '@/config/site.ts';
import { getSiteUrl } from '@/lib/supabase/config';

type SharePageProps = { params: Promise<{ id: string }> };

// Le statut 404 doit être décidé avant le flux, comme pour les pages de détail.
export const instant = false;

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  let creation: CreationItem | null = null;
  try {
    creation = await loadShareCreation(id);
  } catch {
    return { title: 'Partage' };
  }
  if (!creation) notFound();

  const description =
    creation.description ?? `${creation.type === 'meme' ? 'Meme' : 'Sticker'} publié : ${creation.title}.`;
  const url = `${getSiteUrl()}/share/${id}`;

  return {
    title: creation.title,
    description,
    alternates: { canonical: `/share/${id}` },
    openGraph: {
      type: 'article',
      siteName: SITE_NAME,
      title: creation.title,
      description,
      url,
      images: [
        {
          url: creation.imageUrl,
          width: creation.width,
          height: creation.height,
          alt: creation.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: creation.title,
      description,
      images: [creation.imageUrl],
    },
  };
}

export default async function SharePage({ params }: SharePageProps) {
  const { id } = await params;
  await connection();

  if (!isUuid(id)) notFound();

  let creation: CreationItem | null = null;
  let loadError = false;
  try {
    creation = await loadShareCreation(id);
  } catch {
    loadError = true;
  }
  if (!creation && !loadError) notFound();

  if (loadError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-xs uppercase tracking-widest text-violet-300">Partage</p>
        <p role="alert" className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Cette création est momentanément indisponible.
        </p>
      </main>
    );
  }

  const item = creation as CreationItem;
  const ctx = await getServerAuth();
  let viewer: ViewerInteractions = { liked: false, favorited: false };
  try {
    viewer = await getViewerInteractions(ctx, item.id);
  } catch {
    // L'état d'interaction ne doit jamais empêcher l'affichage public.
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <p className="text-xs uppercase tracking-widest text-violet-300">Partage</p>
      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="mx-auto max-h-[70vh] w-full object-contain"
                />
              </div>

              <div className="space-y-5">
                <div>
                  <p className="text-xs uppercase tracking-widest text-violet-300">
                    {item.type === 'meme' ? 'Meme' : 'Sticker'}
                  </p>
                  <h1 className="mt-2 text-3xl font-bold text-white">{item.title}</h1>
                  <p className="mt-2 text-xs text-slate-400">
                    {item.width} × {item.height} · {item.fileFormat.toUpperCase()}
                  </p>
                </div>

                {item.description ? (
                  <p className="text-sm leading-relaxed text-slate-300">{item.description}</p>
                ) : null}

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <dt className="text-xs text-slate-400">Téléchargements</dt>
                    <dd className="mt-1 font-semibold text-white">{item.downloadsCount}</dd>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <dt className="text-xs text-slate-400">Statut</dt>
                    <dd className="mt-1 font-semibold text-white">Publié</dd>
                  </div>
                </dl>

                <CreationActions
                  creationId={item.id}
                  authenticated={Boolean(ctx)}
                  loginHref={`/login?returnTo=${encodeURIComponent(`/share/${id}`)}`}
                  initialLiked={viewer.liked}
                  initialFavorited={viewer.favorited}
                  initialLikesCount={item.likesCount}
                />

                <ShareActions
                  id={item.id}
                  slug={item.slug}
                  title={item.title}
                  description={item.description}
                  fileFormat={item.fileFormat}
                  shareUrl={`${getSiteUrl()}/share/${id}`}
                />

                <Link
                  href={`/${item.type}s/${item.slug}`}
                  className="inline-flex text-sm font-semibold text-violet-300 hover:text-violet-200"
                >
                  Voir dans la bibliothèque
                </Link>
              </div>
            </div>
    </main>
  );
}
