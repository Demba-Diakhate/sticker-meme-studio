import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
};

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, id, name, className, ...props },
  ref
) {
  const fieldId = id ?? name;
  const descriptionId = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;

  return (
    <div className="space-y-2">
      <label htmlFor={fieldId} className="block text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={descriptionId}
        className={cn(
          'w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30',
          error && 'border-rose-500/70',
          className
        )}
        {...props}
      />
      {error ? (
        <p id={descriptionId} className="text-sm text-rose-300">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-xs text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
