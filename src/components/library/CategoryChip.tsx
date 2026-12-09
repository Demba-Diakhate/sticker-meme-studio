'use client';

import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

/**
 * Pastille de catégorie de la galerie : bouton à bascule (aria-pressed)
 * naviguant par le routeur, pour rester valide en ARIA (un lien ne peut
 * pas porter aria-pressed).
 */
export function CategoryChip({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      data-testid="category-chip"
      aria-pressed={active}
      aria-current={active ? 'page' : undefined}
      onClick={() => router.push(href)}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium',
        active
          ? 'border-primary bg-primary text-on-brand'
          : 'border-line bg-surface text-ink hover:bg-surface-hover',
      )}
    >
      {label}
    </button>
  );
}
