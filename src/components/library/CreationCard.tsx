import Link from 'next/link';
import { Heart, Image as ImageIcon } from 'lucide-react';
import type { CreationItem } from '@/features/library/types';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date);
}

export function CreationCard({ creation }: { creation: CreationItem }) {
  const image = creation.thumbnailUrl ?? creation.imageUrl;

  return (
    <li className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-e1 transition hover:border-primary/50">
      <Link href={`/${creation.type}/${creation.slug}`} className="block">
        <div className="aspect-video bg-gray-100">
          {/* Images publiques servies par Storage : next/image exigerait une liste d'hôtes figée. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={`Aperçu de ${creation.title}`}
            loading="lazy"
            className="size-full object-contain"
          />
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-primary">
            {creation.type === 'meme' ? 'Meme' : 'Sticker'}
            <span className="text-muted">·</span>
            <span className="text-muted">{formatDate(creation.createdAt)}</span>
          </div>
          <h3 className="truncate text-base font-semibold text-ink">{creation.title}</h3>
          <p className="flex items-center gap-1 text-xs text-muted">
            <Heart aria-hidden className="size-3" /> {creation.likesCount}
            <ImageIcon aria-hidden className="ml-2 size-3" /> {creation.fileFormat.toUpperCase()}
          </p>
        </div>
      </Link>
    </li>
  );
}
