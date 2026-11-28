import Link from 'next/link';
import { Heart, Image as ImageIcon, Share2 } from 'lucide-react';
import { CreationActions } from '@/components/interactions/CreationActions';
import type { ViewerInteractions } from '@/features/interactions/types';
import type { CreationItem } from '@/features/library/types';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(date);
}

type Props = {
  creation: CreationItem;
  viewer?: ViewerInteractions;
  authenticated?: boolean;
  loginHref?: string;
};

export function CreationDetail({
  creation,
  viewer = { liked: false, favorited: false },
  authenticated = false,
  loginHref = '/login',
}: Props) {
  return (
    <article className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={creation.imageUrl}
          alt={creation.title}
          className="mx-auto max-h-[70vh] w-full object-contain"
        />
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-violet-300">
            {creation.type === 'meme' ? 'Meme' : 'Sticker'}
          </p>
          <h2 className="mt-2 text-3xl font-bold text-white">{creation.title}</h2>
          <p className="mt-2 text-xs text-slate-400">{formatDate(creation.createdAt)}</p>
        </div>

        {creation.description ? (
          <p className="text-sm leading-relaxed text-slate-300">{creation.description}</p>
        ) : null}

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <dt className="flex items-center gap-1 text-xs text-slate-400">
              <Heart aria-hidden className="size-3" /> J’aime
            </dt>
            <dd className="mt-1 font-semibold text-white">{creation.likesCount}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <dt className="flex items-center gap-1 text-xs text-slate-400">
              <ImageIcon aria-hidden className="size-3" /> Format
            </dt>
            <dd className="mt-1 font-semibold text-white">
              {creation.fileFormat.toUpperCase()} · {creation.width}×{creation.height}
            </dd>
          </div>
        </dl>

        <CreationActions
          creationId={creation.id}
          authenticated={authenticated}
          loginHref={loginHref}
          initialLiked={viewer.liked}
          initialFavorited={viewer.favorited}
          initialLikesCount={creation.likesCount}
        />

        <div className="flex flex-wrap gap-4">
          <Link href={`/${creation.type}s`} className="inline-flex text-sm font-semibold text-violet-300 hover:text-violet-200">
            Retour à la bibliothèque
          </Link>
          <Link
            href={`/share/${creation.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-300 hover:text-violet-200"
          >
            <Share2 aria-hidden className="size-4" /> Partager / télécharger
          </Link>
        </div>
      </div>
    </article>
  );
}
