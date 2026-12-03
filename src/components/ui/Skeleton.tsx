import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

/** Balayage 1,4 s ; l'animation est coupée par `prefers-reduced-motion` dans tokens.css. */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-shimmer rounded-md bg-gray-100 [background:linear-gradient(90deg,var(--gray-100)_25%,var(--gray-50)_50%,var(--gray-100)_75%)] [background-size:200%_100%]',
        className
      )}
      {...props}
    />
  );
}
