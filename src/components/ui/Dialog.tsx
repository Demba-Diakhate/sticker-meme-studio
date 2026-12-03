'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';
import { IconButton } from './IconButton';

type DialogProps = {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function Dialog({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: DialogProps) {
  const titleId = `dialog-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-modal)] bg-overlay" />
        <DialogPrimitive.Content
          aria-labelledby={titleId}
          aria-describedby={description ? `${titleId}-description` : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-[var(--z-modal)] flex max-h-dvh w-full flex-col gap-4 rounded-t-xl bg-surface p-5 text-ink shadow-e4 focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[92vw] sm:max-w-[var(--dialog-max-width)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg',
            className
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <DialogPrimitive.Title id={titleId} className="text-lg font-semibold">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <IconButton label={messages['common.close']}>
                <X aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          {description ? (
            <DialogPrimitive.Description id={`${titleId}-description`} className="text-sm text-muted">
              {description}
            </DialogPrimitive.Description>
          ) : null}
          <div className="min-h-0 overflow-y-auto">{children}</div>
          {footer ? <div className="flex justify-end gap-2">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
