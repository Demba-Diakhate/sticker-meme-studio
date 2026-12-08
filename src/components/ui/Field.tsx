'use client';

import { X } from 'lucide-react';
import {
  forwardRef,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  clearable?: boolean;
  'data-testid'?: string;
};

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  {
    label,
    error,
    hint,
    icon,
    clearable = true,
    id,
    name,
    className,
    value,
    defaultValue,
    onChange,
    disabled,
    readOnly,
    type = 'text',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const fieldId = id ?? name ?? generatedId;
  const descriptionId = error
    ? `${fieldId}-error`
    : hint
      ? `${fieldId}-hint`
      : undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalValue, setInternalValue] = useState(() =>
    typeof defaultValue === 'string' || typeof defaultValue === 'number'
      ? String(defaultValue)
      : ''
  );

  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

  const isControlled = value !== undefined;
  const currentValue = isControlled ? String(value ?? '') : internalValue;
  const canClear =
    clearable &&
    currentValue.length > 0 &&
    !disabled &&
    !readOnly &&
    type !== 'password';

  const clear = () => {
    const input = inputRef.current;
    if (!input) return;
    if (!isControlled) setInternalValue('');

    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set;
    nativeSetter?.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          >
            {icon}
          </span>
        ) : null}
        <input
          ref={inputRef}
          id={fieldId}
          name={name}
          type={type}
          value={value}
          defaultValue={isControlled ? undefined : defaultValue}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={Boolean(error)}
          aria-describedby={descriptionId}
          onChange={(event) => {
            if (!isControlled) setInternalValue(event.target.value);
            onChange?.(event);
          }}
          className={cn(
            'h-10 w-full rounded-md border border-line-strong bg-surface text-base text-ink placeholder:text-muted pointer-coarse:h-11 pointer-coarse:text-md focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30',
            icon && 'pl-10',
            canClear && 'pr-11',
            error && 'border-danger',
            className
          )}
          {...props}
        />
        {canClear ? (
          <button
            type="button"
            aria-label={messages['common.clear']}
            title={messages['common.clear']}
            onClick={clear}
            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-ink pointer-coarse:h-11 pointer-coarse:w-11"
          >
            <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={descriptionId} className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
