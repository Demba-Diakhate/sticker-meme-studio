import { LoaderCircle } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'icon';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-brand shadow-e1 hover:bg-primary-hover active:bg-primary-active disabled:shadow-none',
  secondary:
    'border border-line-strong bg-surface text-ink shadow-e1 hover:bg-surface-hover active:bg-surface-active disabled:shadow-none',
  ghost: 'bg-transparent text-ink hover:bg-surface-hover active:bg-surface-active',
  destructive:
    'border border-danger/40 bg-surface text-danger hover:bg-danger/10 active:bg-danger/15 disabled:shadow-none',
  icon:
    'h-10 w-10 border border-transparent bg-transparent text-ink hover:bg-surface-hover active:bg-surface-active pointer-coarse:h-11 pointer-coarse:w-11 [aria-pressed=true]:bg-primary-tint [aria-pressed=true]:text-primary',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    fullWidth = false,
    loading = false,
    className,
    type = 'button',
    disabled,
    children,
    ...props
  },
  ref
) {
  const iconOnly = variant === 'icon';

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold text-base transition-[background-color,color,box-shadow,opacity] duration-100 ease-brand disabled:cursor-not-allowed disabled:opacity-40',
        iconOnly ? 'p-0' : 'h-10 px-4 pointer-coarse:h-11 pointer-coarse:min-w-11',
        fullWidth && 'w-full',
        VARIANTS[variant],
        className
      )}
      {...props}
    >
      <span className={cn('inline-flex items-center justify-center gap-2', loading && 'invisible')}>
        {children}
      </span>
      {loading ? (
        <LoaderCircle aria-hidden="true" className="absolute h-4 w-4 animate-spin" />
      ) : null}
    </button>
  );
});
