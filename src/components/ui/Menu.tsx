'use client';

import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export const Menu = DropdownMenuPrimitive.Root;
export const MenuTrigger = DropdownMenuPrimitive.Trigger;

export function MenuContent({
  className,
  sideOffset = 8,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'z-[var(--z-popover)] min-w-[var(--menu-min-width)] rounded-lg bg-surface p-1 text-ink shadow-e3 focus:outline-none',
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

type MenuItemProps = ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
  icon?: ReactNode;
  shortcut?: string;
  destructive?: boolean;
};

export function MenuItem({
  className,
  icon,
  shortcut,
  destructive = false,
  children,
  ...props
}: MenuItemProps) {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        'flex h-9 min-h-9 cursor-pointer select-none items-center gap-3 rounded-md px-3 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-surface-hover pointer-coarse:h-11 pointer-coarse:min-h-11',
        destructive && 'text-danger',
        className
      )}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className="shrink-0 text-muted">
          {icon}
        </span>
      ) : null}
      <span className="flex-1 truncate">{children}</span>
      {shortcut ? (
        <span className="shrink-0 text-xs text-muted">{shortcut}</span>
      ) : null}
    </DropdownMenuPrimitive.Item>
  );
}

export function MenuSeparator({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      className={cn('my-1 h-px bg-line', className)}
      {...props}
    />
  );
}

export const MenuLabel = ({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>) => (
  <DropdownMenuPrimitive.Label
    className={cn('px-3 py-1.5 text-xs font-semibold text-muted', className)}
    {...props}
  />
);
