'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Circle,
  Image as ImageIcon,
  MessageCircle,
  Ruler,
  Smartphone,
  Smile,
  Square,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';
import { parsePositiveDimension } from '@/lib/editor/creation-formats.ts';

const SHORTCUTS: ReadonlyArray<{
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
}> = [
  {
    id: 'meme-carre',
    label: messages['creationFormat.meme-carre'],
    icon: Square,
    color: 'bg-brand-100 text-brand-700',
  },
  {
    id: 'meme-portrait',
    label: messages['creationFormat.meme-portrait'],
    icon: Smartphone,
    color: 'bg-brand-50 text-brand-700',
  },
  {
    id: 'story',
    label: messages['creationFormat.story'],
    icon: Smartphone,
    color: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'sticker-whatsapp',
    label: messages['creationFormat.sticker-whatsapp'],
    icon: ImageIcon,
    color: 'bg-emerald-100 text-emerald-800',
  },
  {
    id: 'sticker-telegram',
    label: messages['creationFormat.sticker-telegram'],
    icon: MessageCircle,
    color: 'bg-sky-100 text-sky-800',
  },
  {
    id: 'emote-discord',
    label: messages['creationFormat.emote-discord'],
    icon: Smile,
    color: 'bg-violet-100 text-violet-800',
  },
  {
    id: 'avatar',
    label: messages['creationFormat.avatar'],
    icon: Circle,
    color: 'bg-rose-100 text-rose-800',
  },
  {
    id: 'custom',
    label: messages['creationFormat.custom'],
    icon: Ruler,
    color: 'bg-gray-100 text-gray-700',
  },
];

/** Rangée de raccourcis de l'accueil (UI_SPEC.md §21.2). */
export function FormatShortcuts() {
  const router = useRouter();
  const [customOpen, setCustomOpen] = useState(false);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const parsedWidth = parsePositiveDimension(width);
  const parsedHeight = parsePositiveDimension(height);
  const valid = parsedWidth !== null && parsedHeight !== null;

  return (
    <>
      <ul className="flex snap-x snap-proximity gap-6 overflow-x-auto px-4 pb-2 sm:justify-center sm:px-0">
        {SHORTCUTS.map(({ id, label, icon: Icon, color }) => (
          <li key={id} className="w-22 shrink-0 snap-start text-center sm:w-22">
            {id === 'custom' ? (
              <button
                type="button"
                data-testid={`home-format-${id}`}
                onClick={() => setCustomOpen(true)}
                className="flex w-full flex-col items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span
                  className={`grid size-14 place-items-center rounded-full sm:size-16 ${color}`}
                >
                  <Icon aria-hidden="true" className="size-7" />
                </span>
                <span className="line-clamp-2 w-22 text-sm font-medium text-ink">{label}</span>
              </button>
            ) : (
              <Link
                href={`/editeur?format=${id}`}
                data-testid={`home-format-${id}`}
                className="flex w-full flex-col items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span
                  className={`grid size-14 place-items-center rounded-full sm:size-16 ${color}`}
                >
                  <Icon aria-hidden="true" className="size-7" />
                </span>
                <span className="line-clamp-2 w-22 text-sm font-medium text-ink hover:text-primary">
                  {label}
                </span>
              </Link>
            )}
          </li>
        ))}
      </ul>

      <Dialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        title={messages['editor.custom.title']}
        description={messages['editor.custom.description']}
        footer={
          <Button
            fullWidth
            disabled={!valid}
            onClick={() => {
              if (!valid) return;
              setCustomOpen(false);
              router.push(`/editeur?format=custom&w=${parsedWidth}&h=${parsedHeight}`);
            }}
          >
            {messages['nav.createDesign']}
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={messages['common.width']}
            name="shortcut-width"
            type="number"
            min={50}
            max={4096}
            value={width}
            onChange={(event) => setWidth(event.target.value)}
          />
          <Field
            label={messages['common.height']}
            name="shortcut-height"
            type="number"
            min={50}
            max={4096}
            value={height}
            onChange={(event) => setHeight(event.target.value)}
          />
        </div>
        {!valid && (width || height) ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {messages['editor.custom.invalid']}
          </p>
        ) : null}
      </Dialog>
    </>
  );
}
