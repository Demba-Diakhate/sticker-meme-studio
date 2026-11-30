import { cn } from '@/lib/utils/cn';

type SeparatorProps = {
  orientation?: 'vertical' | 'horizontal';
  className?: string;
};

/** Séparateur de barre d'outils : 1 × 20 avec 4 px de marge de chaque côté. */
export function Separator({ orientation = 'vertical', className }: SeparatorProps) {
  return (
    <span
      role="separator"
      aria-orientation={orientation}
      className={cn(
        'shrink-0 bg-line',
        orientation === 'vertical' ? 'mx-1 h-5 w-px' : 'my-1 h-px w-full',
        className
      )}
    />
  );
}
