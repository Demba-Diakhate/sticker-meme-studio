'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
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
  variant?: 'navigation' | 'settings';
  onSnapChange?: (snap: 'peek' | 'full') => void;
  children: ReactNode;
  className?: string;
  dataTestId?: string;
};

type DragState = {
  pointerId: number;
  startY: number;
  startTime: number;
  height: number;
};

/** Feuille non modale : le canvas reste visible et le focus peut en sortir. */
export function BottomSheet({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  snap = 'full',
  variant = 'settings',
  onSnapChange,
  children,
  className,
  dataTestId,
}: BottomSheetProps) {
  const titleId = `sheet-${title.replace(/\s+/g, '-').toLowerCase()}`;
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const currentSnap = snap;

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (variant !== 'navigation' && variant !== 'settings') return;
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const element = contentRef.current;
    if (!element) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTime: performance.now(),
      height: element.getBoundingClientRect().height,
    };
    // La capture doit rester sur l'élément qui écoute le glissement
    // (poignée ou en-tête), sinon les pointermove le contournent.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture implicite du pointeur tactile : les mouvements suivent.
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = event.clientY - drag.startY;
    setDragOffset(delta > 0 ? delta : delta / 3);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const delta = event.clientY - drag.startY;
    const velocity = delta / Math.max(1, performance.now() - drag.startTime);
    setDragOffset(0);

    if (delta > Math.max(72, drag.height * 0.3) || velocity > 0.7) {
      onOpenChange(false);
      return;
    }
    if (variant !== 'navigation') return;
    if (delta > 56 && currentSnap === 'full') {
      onSnapChange?.('peek');
    } else if (delta < -56 && currentSnap === 'peek') {
      onSnapChange?.('full');
    }
  }

  const heightStyle =
    variant === 'navigation'
      ? { height: `var(--sheet-${currentSnap}-height)` }
      : { maxHeight: 'var(--sheet-settings-height)' };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          ref={contentRef}
          // Le focus du textarea caché de Fabric (clic canvas) ne doit pas
          // fermer la feuille non modale : la fermeture au toucher extérieur
          // est gérée par l’éditeur (§16.5).
          onFocusOutside={(event) => event.preventDefault()}
          data-testid={dataTestId ?? 'bottom-sheet'}
          data-bottom-sheet="true"
          aria-modal="false"
          aria-labelledby={titleId}
          aria-describedby={description ? `${titleId}-description` : undefined}
          className={cn(
            'fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex flex-col rounded-t-xl bg-surface pb-[env(safe-area-inset-bottom)] text-ink shadow-e4 focus:outline-none',
            variant === 'navigation' && 'transition-transform duration-[var(--dur-sheet)] ease-brand',
            className
          )}
          style={{
            ...heightStyle,
            transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
          }}
        >
          <div
            aria-hidden="true"
            data-testid="sheet-handle"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="mx-auto mt-2 h-4 w-16 shrink-0 touch-none"
          >
            <span className="mx-auto mt-2 block h-1 w-9 rounded-full bg-gray-300" />
          </div>
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="flex h-12 shrink-0 touch-none items-center justify-between gap-4 px-4"
          >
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
          <div className="min-h-0 flex-1 overscroll-contain overflow-y-auto px-4 pb-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
