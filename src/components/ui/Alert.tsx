import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export type AlertVariant = 'danger' | 'success' | 'info';

const VARIANTS: Record<AlertVariant, { className: string; icon: LucideIcon }> = {
  danger: {
    className: 'border-danger/40 bg-danger/10 text-danger',
    icon: AlertTriangle,
  },
  success: {
    className: 'border-success/40 bg-success/10 text-success',
    icon: CheckCircle2,
  },
  info: {
    className: 'border-line bg-surface-hover text-ink',
    icon: Info,
  },
};

type AlertProps = {
  variant?: AlertVariant;
  children: ReactNode;
  className?: string;
};

/** Bandeau sémantique tokenisé (charte marque), utilisé par l’auth et l’admin. */
export function Alert({ variant = 'info', children, className }: AlertProps) {
  const { className: variantClassName, icon: Icon } = VARIANTS[variant];
  return (
    <p
      role={variant === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-4 py-3 text-sm',
        variantClassName,
        className,
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
