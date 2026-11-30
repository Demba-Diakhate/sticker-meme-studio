'use client';

import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type ScrollAreaProps = {
  children: ReactNode;
  className?: string;
  viewportClassName?: string;
  orientation?: 'vertical' | 'horizontal' | 'both';
};

export function ScrollArea({
  children,
  className,
  viewportClassName,
  orientation = 'vertical',
}: ScrollAreaProps) {
  return (
    <ScrollAreaPrimitive.Root
      type="hover"
      scrollHideDelay={400}
      className={cn('relative overflow-hidden', className)}
    >
      <ScrollAreaPrimitive.Viewport
        className={cn('h-full w-full rounded-md', viewportClassName)}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== 'horizontal' ? (
        <ScrollBar orientation="vertical" />
      ) : null}
      {orientation !== 'vertical' ? (
        <ScrollBar orientation="horizontal" />
      ) : null}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

function ScrollBar({
  orientation,
}: {
  orientation: 'vertical' | 'horizontal';
}) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      orientation={orientation}
      className={cn(
        'flex touch-none select-none p-0.5 transition-colors duration-100',
        orientation === 'vertical' ? 'h-full w-2' : 'h-2 w-full flex-col'
      )}
    >
      <ScrollAreaPrimitive.Thumb className="relative flex-1 rounded-full bg-gray-300" />
    </ScrollAreaPrimitive.Scrollbar>
  );
}
