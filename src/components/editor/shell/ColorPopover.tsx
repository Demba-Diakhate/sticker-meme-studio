'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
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

const RECENTS_KEY = 'meme-studio:recent-colors';
const RECENTS_LIMIT = 16;
const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

function readRecents(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string => typeof item === 'string' && HEX_PATTERN.test(item),
    );
  } catch {
    return [];
  }
}

/**
 * Contenu du sélecteur de couleur (§12.1) : palette par défaut de 48 couleurs,
 * couleurs récentes mémorisées et saisie hexadécimale. Réutilisé en popover
 * (bureau) et en feuille inline (mobile, §16.5).
 */
export function ColorPickerPanel({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  const [custom, setCustom] = useState(value || '#FFFFFF');
  const [recents, setRecents] = useState<string[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const nativeInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Diffère la lecture du stockage hors de la phase synchrone de l’effet.
    void Promise.resolve().then(() => {
      if (!cancelled) setRecents(readRecents());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function remember(color: string) {
    if (!HEX_PATTERN.test(color)) return;
    setRecents((current) => {
      const next = [
        color.toUpperCase(),
        ...current.filter((item) => item.toUpperCase() !== color.toUpperCase()),
      ].slice(0, RECENTS_LIMIT);
      try {
        window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      } catch {
        /* stockage indisponible : les récentes restent en mémoire */
      }
      return next;
    });
  }

  function apply(color: string) {
    setCustom(color);
    onChange(color);
    remember(color);
  }

  async function pickWithEyeDropper() {
    const EyeDropperCtor = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } })
      .EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const result = await new EyeDropperCtor().open();
      apply(result.sRGBHex);
    } catch {
      // L'utilisateur a annulé : la sélection reste intacte.
    }
  }

  const swatchClass = (selected: boolean) =>
    cn(
      'size-9 min-[768px]:size-7 rounded-md border border-line-strong transition hover:scale-105',
      selected && 'ring-2 ring-[var(--selection)] ring-offset-2 ring-offset-[var(--bg-surface)]',
    );

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void pickWithEyeDropper()}
          className="inline-flex h-9 items-center gap-1 rounded-md bg-surface-hover px-2 text-xs font-medium text-ink"
        >
          <Pipette aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {messages['context.eyedropper']}
        </button>
        <button
          type="button"
          data-testid="color-custom-button"
          aria-expanded={showCustom}
          onClick={() => setShowCustom((open) => !open)}
          className="inline-flex h-9 flex-1 items-center gap-2 rounded-md bg-surface-hover px-2 text-xs font-medium text-ink hover:bg-surface-active"
        >
          {messages['context.customColor']}
        </button>
      </div>
      {showCustom ? (
        <div className="mb-3 flex items-center gap-2">
          <input
            ref={nativeInputRef}
            type="color"
            aria-label={messages['context.customColor']}
            value={HEX_PATTERN.test(custom) ? custom : '#FFFFFF'}
            onChange={(event) => {
              setCustom(event.target.value);
              onChange(event.target.value);
            }}
            onBlur={() => remember(custom)}
            className="size-9 cursor-pointer rounded-md border border-line-strong bg-surface p-1"
          />
          <span className="text-xs text-muted">{custom.toUpperCase()}</span>
        </div>
      ) : null}
      <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-muted">
        {messages['context.defaultColors']}
      </p>
      <div className="grid grid-cols-8 gap-1 min-[768px]:gap-2">
        {DEFAULT_COLOR_PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            data-testid="color-default-swatch"
            data-color={color}
            aria-label={color}
            title={color}
            onClick={() => apply(color)}
            style={{ backgroundColor: color }}
            className={swatchClass(value.toLowerCase() === color.toLowerCase())}
          />
        ))}
      </div>
      {recents.length > 0 ? (
        <>
          <p className="mb-2 mt-4 text-2xs font-semibold uppercase tracking-widest text-muted">
            {messages['context.recentColors']}
          </p>
          <div className="grid grid-cols-8 gap-1 min-[768px]:gap-2">
            {recents.map((color) => (
              <button
                key={color}
                type="button"
                data-testid="color-recent-swatch"
                data-color={color}
                aria-label={color}
                title={color}
                onClick={() => apply(color)}
                style={{ backgroundColor: color }}
                className={swatchClass(value.toLowerCase() === color.toLowerCase())}
              />
            ))}
          </div>
        </>
      ) : null}
      <input
        data-testid="color-hex-input"
        aria-label={messages['common.value']}
        value={custom}
        onChange={(event) => setCustom(event.target.value)}
        onBlur={() => {
          if (HEX_PATTERN.test(custom)) apply(custom);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && HEX_PATTERN.test(custom)) apply(custom);
        }}
        className="mt-3 h-9 w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
      />
    </div>
  );
}

/** Sélecteur de couleur compact (UI_SPEC.md §12.1), sans dépendance externe. */
export function ColorPopover({ label, value, onChange, trigger, triggerTestId }: ColorPopoverProps) {
  return (
    <Popover
      align="start"
      contentTestId="color-picker"
      className="w-[92vw] max-w-[348px] min-[768px]:w-[296px] min-[768px]:max-w-none"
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
      <ColorPickerPanel value={value} onChange={onChange} />
    </Popover>
  );
}
