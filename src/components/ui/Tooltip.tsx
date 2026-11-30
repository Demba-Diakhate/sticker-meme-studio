'use client';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export const TooltipProvider = ({
  children,
  ...props
}: ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>) => (
  <TooltipPrimitive.Provider delayDuration={500} skipDelayDuration={0} {...props}>
    {children}
  </TooltipPrimitive.Provider>
);

type TooltipProps = {
  label: string;
  shortcut?: string;
  children: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
};

/** Infobulle bureau uniquement : le variant `pointer-fine` masque le contenu sur tactile. */
export function Tooltip({ label, shortcut, children, side = 'bottom' }: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className="hidden max-w-[var(--popover-width)] rounded-md bg-gray-900 px-2 py-1.5 text-xs text-gray-0 shadow-e2 pointer-fine:block"
        >
          {label}
          {shortcut ? <span className="ml-2 text-gray-300">{shortcut}</span> : null}
          <TooltipPrimitive.Arrow className="fill-gray-900" width={12} height={6} />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
