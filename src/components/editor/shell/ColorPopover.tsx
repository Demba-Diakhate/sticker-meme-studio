'use client';

import { useState, type ReactNode } from 'react';
import { Pipette } from 'lucide-react';
import { Popover } from '@/components/ui/Popover';
import { messages } from '@/config/messages.fr.ts';
import { DEFAULT_COLOR_PALETTE } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';

type ColorPopoverProps = {
  label: string;
  value: string;
  onChange: (color: string) => void;
  trigger?: ReactNode;
  triggerTestId?: string;
};

/** Sélecteur de couleur compact (UI_SPEC.md §12.1), sans dépendance externe. */
export function ColorPopover({ label, value, onChange, trigger, triggerTestId }: ColorPopoverProps) {
  const [custom, setCustom] = useState(value || '#FFFFFF');

  async function pickWithEyeDropper() {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } })
      .EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const result = await new EyeDropperCtor().open();
      setCustom(result.sRGBHex);
      onChange(result.sRGBHex);
    } catch {
      // L'utilisateur a annulé : la sélection reste intacte.
    }
  }

  return (
    <Popover
      align="start"
      contentTestId="color-picker"
      className="w-[296px]"
      trigger={
        trigger ?? (
          <button
            type="button"
            data-testid={triggerTestId}
            aria-label={label}
            title={label}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-2 text-sm font-medium text-ink hover:bg-surface-hover"
          >
            <span
              className="size-5 rounded border border-line-strong"
              style={{ backgroundColor: value || 'transparent' }}
            />
            {label}
          </button>
        )
      }
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void pickWithEyeDropper()}
          className="inline-flex h-9 items-center gap-1 rounded-md bg-surface-hover px-2 text-xs font-medium text-ink"
        >
          <Pipette aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {messages['context.eyedropper']}
        </button>
        <label className="inline-flex h-9 flex-1 items-center gap-2 rounded-md bg-surface-hover px-2 text-xs font-medium text-ink">
          <input
            type="color"
            aria-label={messages['context.customColor']}
            value={/^#[0-9a-f]{6}$/i.test(custom) ? custom : '#FFFFFF'}
            onChange={(event) => {
              setCustom(event.target.value);
              onChange(event.target.value);
            }}
            className="size-6 cursor-pointer border-0 bg-transparent p-0"
          />
          {messages['context.customColor']}
        </label>
      </div>
      <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-muted">
        {messages['context.defaultColors']}
      </p>
      <div className="grid grid-cols-8 gap-2">
        {DEFAULT_COLOR_PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            data-testid="color-default-swatch"
            data-color={color}
            aria-label={color}
            title={color}
            onClick={() => {
              setCustom(color);
              onChange(color);
            }}
            style={{ backgroundColor: color }}
            className={cn(
              'size-7 rounded-md border border-line-strong transition hover:scale-105',
              value.toLowerCase() === color.toLowerCase() &&
                'ring-2 ring-[var(--selection)] ring-offset-2 ring-offset-[var(--bg-surface)]'
            )}
          />
        ))}
      </div>
      <input
        aria-label={messages['common.value']}
        value={custom}
        onChange={(event) => setCustom(event.target.value)}
        onBlur={() => {
          if (/^#[0-9a-f]{6}$/i.test(custom)) onChange(custom);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && /^#[0-9a-f]{6}$/i.test(custom)) onChange(custom);
        }}
        className="mt-3 h-9 w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
      />
    </Popover>
  );
}
