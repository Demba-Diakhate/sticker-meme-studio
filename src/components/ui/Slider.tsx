'use client';

import * as SliderPrimitive from '@radix-ui/react-slider';
import { useState, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';

type SliderProps = Omit<
  ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
  'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit' | 'children'
> & {
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
  suffix?: string;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function Slider({
  label,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  onValueChange,
  onValueCommit,
  suffix,
  className,
  ...props
}: SliderProps) {
  const isControlled = value !== undefined;
  const [fallback, setFallback] = useState(defaultValue ?? min);
  const current = isControlled ? value : fallback;
  const [draftState, setDraftState] = useState(() => ({
    value: current,
    text: String(current),
  }));

  // Ajustement dérivé pendant le rendu : évite un effet qui déclencherait un
  // rendu en cascade, tout en resynchronisant le champ si la valeur contrôlée change.
  if (draftState.value !== current) {
    setDraftState({ value: current, text: String(current) });
  }

  const draft = draftState.text;

  const apply = (next: number, commit = false) => {
    const bounded = clamp(Math.round(next / step) * step, min, max);
    if (!isControlled) setFallback(bounded);
    setDraftState({ value: bounded, text: String(bounded) });
    onValueChange?.(bounded);
    if (commit) onValueCommit?.(bounded);
  };

  const commitDraft = () => {
    const parsed = Number(draft.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      apply(parsed, true);
    } else {
      setDraftState({ value: current, text: String(current) });
    }
  };

  const onNumberKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const delta = (event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1);
    apply(current + delta, true);
  };

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <SliderPrimitive.Root
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={[current]}
        onValueChange={(values) => apply(values[0])}
        onValueCommit={(values) => onValueCommit?.(values[0])}
        className="relative flex h-10 flex-1 touch-none select-none items-center pointer-coarse:h-11"
        {...props}
      >
        <SliderPrimitive.Track className="relative h-1 w-full grow rounded-full bg-gray-200">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-brand-500" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-4 w-4 rounded-full border-2 border-brand-500 bg-gray-0 shadow-e1 transition-transform duration-100 hover:scale-105 pointer-coarse:h-6 pointer-coarse:w-6" />
      </SliderPrimitive.Root>
      <div className="relative w-[var(--numeric-field-width)] shrink-0">
        <input
          type="text"
          inputMode="decimal"
          aria-label={`${messages['common.value']} ${label}`}
          value={draft}
          onChange={(event) =>
            setDraftState((state) => ({ ...state, text: event.target.value }))
          }
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitDraft();
            } else {
              onNumberKeyDown(event);
            }
          }}
          data-tabular
          className="h-10 w-full rounded-md border border-line-strong bg-surface px-2 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30 pointer-coarse:h-11"
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted">
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}
