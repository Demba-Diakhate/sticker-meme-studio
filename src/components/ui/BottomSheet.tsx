'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';
import { IconButton } from './IconButton';

type BottomSheetProps = {
  trigger?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  snap?: 'peek' | 'full';
  children: ReactNode;
  className?: string;
};

/** Feuille non modale : le canvas reste visible et le focus peut en sortir. */
export function BottomSheet({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  snap = 'full',
  children,
  className,
}: BottomSheetProps) {
  const titleId = `sheet-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-labelledby={titleId}
          aria-describedby={description ? `${titleId}-description` : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex flex-col rounded-t-xl bg-surface pb-[env(safe-area-inset-bottom)] text-ink shadow-e4 focus:outline-none',
            snap === 'peek'
              ? 'max-h-[var(--sheet-peek-height)]'
              : 'max-h-[var(--sheet-full-height)]',
            className
          )}
        >
          <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-gray-300" />
          <div className="flex h-12 shrink-0 items-center justify-between gap-4 px-4">
            <DialogPrimitive.Title id={titleId} className="text-md font-semibold">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <IconButton label={messages['common.close']}>
                <X aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          {description ? (
            <DialogPrimitive.Description id={`${titleId}-description`} className="px-4 text-xs text-muted">
              {description}
            </DialogPrimitive.Description>
          ) : null}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
