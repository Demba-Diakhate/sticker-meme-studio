'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Circle,
  Image as ImageIcon,
  MessageCircle,
  RectangleHorizontal,
  Ruler,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Square,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { AdaptiveOverlay } from '@/components/ui/AdaptiveOverlay';
import { messages } from '@/config/messages.fr.ts';
import {
  CREATION_FORMATS,
  creationFormatDimensions,
  creationFormatLabel,
  parsePositiveDimension,
} from '@/lib/editor/creation-formats.ts';

const FORMAT_ICONS: Record<string, LucideIcon> = {
  'meme-carre': Square,
  'meme-portrait': Smartphone,
  'meme-paysage': RectangleHorizontal,
  story: Smartphone,
  'sticker-whatsapp': ImageIcon,
  'sticker-telegram': MessageCircle,
  'emote-discord': Smile,
  avatar: Circle,
  banniere: RectangleHorizontal,
  custom: Ruler,
};

export function CreateDesignMenu() {
  const router = useRouter();
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const parsedWidth = parsePositiveDimension(width);
  const parsedHeight = parsePositiveDimension(height);
  const valid = parsedWidth !== null && parsedHeight !== null;

  const trigger = (
    <Button
      variant="primary"
      aria-label={messages['nav.createDesign']}
      className="px-3 sm:px-4"
    >
      <span className="sm:hidden">{messages['nav.createShort']}</span>
      <span className="hidden sm:inline">{messages['nav.createDesign']}</span>
    </Button>
  );

  return (
    <AdaptiveOverlay
      trigger={trigger}
      title={messages['create.title']}
      side="bottom"
      align="end"
      className="w-[var(--popover-width)] max-w-[92vw] p-3"
    >
      <div className="space-y-1">
        {CREATION_FORMATS.filter((format) => format.id !== 'custom').map((format) => {
          const Icon = FORMAT_ICONS[format.id] ?? Square;
          return (
            <Link
              key={format.id}
              href={`/editeur?format=${format.id}`}
              className="flex min-h-12 items-center gap-3 rounded-md px-2 text-ink hover:bg-surface-hover"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate text-base font-medium">
                {creationFormatLabel(format)}
              </span>
              <span className="shrink-0 text-sm text-muted">
                {creationFormatDimensions(format)}
              </span>
            </Link>
          );
        })}

        <div className="mt-2 space-y-3 border-t border-line pt-3">
          <div className="grid grid-cols-2 gap-2">
            <Field
              label={messages['common.width']}
              name="custom-width"
              type="number"
              min={50}
              max={4096}
              value={width}
              onChange={(event) => setWidth(event.target.value)}
            />
            <Field
              label={messages['common.height']}
              name="custom-height"
              type="number"
              min={50}
              max={4096}
              value={height}
              onChange={(event) => setHeight(event.target.value)}
            />
          </div>
          {!valid && (width || height) ? (
            <p role="alert" className="text-sm text-danger">
              {messages['editor.custom.invalid']}
            </p>
          ) : null}
          <Button
            fullWidth
            disabled={!valid}
            onClick={() => {
              if (!valid) return;
              router.push(`/editeur?format=custom&w=${parsedWidth}&h=${parsedHeight}`);
            }}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            {messages['create.title']}
          </Button>
        </div>
      </div>
    </AdaptiveOverlay>
  );
}
