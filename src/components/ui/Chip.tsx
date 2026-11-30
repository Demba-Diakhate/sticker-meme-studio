import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function Chip({ selected = false, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors duration-100 pointer-coarse:h-11 pointer-coarse:px-4',
        selected
          ? 'bg-gray-900 text-gray-0'
          : 'bg-gray-50 text-ink hover:bg-surface-hover',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
