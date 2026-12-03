'use client';

import * as SwitchPrimitive from '@radix-ui/react-switch';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils/cn';

type SwitchProps = Omit<ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>, 'asChild'> & {
  label: string;
};

export function Switch({ label, className, id, ...props }: SwitchProps) {
  const switchId = id ?? label.replace(/\s+/g, '-').toLowerCase();

  return (
    <div className="inline-flex min-h-10 items-center gap-3 pointer-coarse:min-h-11">
      <SwitchPrimitive.Root
        id={switchId}
        aria-label={label}
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full bg-gray-300 transition-colors duration-100 data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-40',
          className
        )}
        {...props}
      >
        <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow-e1 transition-transform duration-100 data-[state=checked]:translate-x-[18px]" />
      </SwitchPrimitive.Root>
      <label htmlFor={switchId} className="text-base text-ink">
        {label}
      </label>
    </div>
  );
}
