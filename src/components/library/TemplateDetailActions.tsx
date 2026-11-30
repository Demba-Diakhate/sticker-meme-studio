'use client';

import Link from 'next/link';
import { Check, Copy, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';
import { cn } from '@/lib/utils/cn';

const PRIMARY_LINK =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-md font-semibold text-on-brand shadow-e1 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function TemplateDetailActions({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const href = `/editeur?modele=${encodeURIComponent(slug)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className="hidden space-y-3 lg:block">
        <Link href={href} className={cn(PRIMARY_LINK, 'min-h-13')}>
          <WandSparkles aria-hidden="true" className="size-5" />
          {messages['template.customize']}
        </Link>
        <Button variant="secondary" fullWidth className="min-h-11" onClick={() => void copyLink()}>
          {copied ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Copy aria-hidden="true" className="size-4" />
          )}
          {copied ? messages['detail.copied'] : messages['template.copyLink']}
        </Button>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-e2 lg:hidden">
        <Link href={href} className={PRIMARY_LINK}>
          <WandSparkles aria-hidden="true" className="size-5" />
          {messages['template.customize']}
        </Link>
      </div>
    </>
  );
}
