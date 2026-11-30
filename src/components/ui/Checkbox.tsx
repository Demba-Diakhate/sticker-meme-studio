import { Check } from 'lucide-react';
import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  description?: string;
};

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, className, id, ...props },
  ref
) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex min-h-10 cursor-pointer items-start gap-3 text-base text-ink pointer-coarse:min-h-11',
        className
      )}
    >
      <input ref={ref} id={id} type="checkbox" className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-sm border border-line-strong bg-surface text-transparent transition-colors duration-100 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:opacity-40"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
      <span className="flex flex-col">
        <span>{label}</span>
        {description ? <span className="text-xs text-muted">{description}</span> : null}
      </span>
    </label>
  );
});
