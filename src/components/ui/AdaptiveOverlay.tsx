'use client';

import { useState, type ReactNode } from 'react';
import { useBreakpoint, type EditorLayoutMode } from '@/hooks/use-breakpoint.ts';
import { BottomSheet } from './BottomSheet';
import { Popover } from './Popover';

type AdaptiveOverlayProps = {
  trigger: ReactNode;
  title: string;
  description?: string;
  children: ReactNode;
  snap?: 'peek' | 'full';
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentTestId?: string;
};

/**
 * Une seule implémentation de contenu, rendue en popover sur bureau/tablette
 * et en feuille du bas sur mobile (UI_SPEC.md §28.1).
 */
export function AdaptiveOverlay(props: AdaptiveOverlayProps) {
  const { mode } = useBreakpoint();

  // La clé force un montage neuf au changement de mode : l'état `open` est
  // réinitialisé sans effet ni setState synchrone, et le déclencheur reste valide.
  return <Overlay key={mode} mode={mode} {...props} />;
}

function Overlay({
  mode,
  trigger,
  title,
  description,
  children,
  snap = 'peek',
  side = 'bottom',
  align = 'start',
  className,
  open: controlledOpen,
  onOpenChange,
  contentTestId,
}: AdaptiveOverlayProps & { mode: EditorLayoutMode }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  if (mode === 'mobile') {
    // La feuille mobile est pleine largeur : les classes de largeur du
    // popover bureau (w-[...], max-w-[...]) sont retirées sur ce mode.
    const sheetClassName = (className ?? '')
      .split(' ')
      .filter((name) => name && !name.startsWith('w-[') && !name.startsWith('max-w-['))
      .join(' ');
    return (
      <BottomSheet
        trigger={trigger}
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        snap={snap}
        variant="settings"
        className={sheetClassName || undefined}
      >
        {contentTestId ? <div data-testid={contentTestId}>{children}</div> : children}
      </BottomSheet>
    );
  }

  return (
    <Popover
      trigger={trigger}
      open={open}
      onOpenChange={setOpen}
      side={side}
      align={align}
      className={className}
      contentTestId={contentTestId}
    >
      {children}
    </Popover>
  );
}
