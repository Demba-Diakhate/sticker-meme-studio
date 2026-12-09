'use client';

import Link from 'next/link';
import { Check, Copy, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';

const PRIMARY_LINK =
  'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-md font-semibold text-on-brand shadow-e1 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:min-h-13';

/**
 * Action principale du détail d'un modèle : barre collante de 72 px sur
 * mobile, bloc statique dans la colonne latérale sur bureau.
 */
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
      <div
        data-testid="template-cta-bar"
        className="fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-e2 lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
      >
        <div className="lg:space-y-3">
          <Link href={href} data-testid="template-customize" className={PRIMARY_LINK}>
            <WandSparkles aria-hidden="true" className="size-5" />
            {messages['template.customize']}
          </Link>
          <Button
            variant="secondary"
            fullWidth
            data-testid="template-copy-link"
            className="hidden min-h-11 lg:inline-flex"
            onClick={() => void copyLink()}
          >
            {copied ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <Copy aria-hidden="true" className="size-4" />
            )}
            {copied ? messages['detail.copied'] : messages['template.copyLink']}
          </Button>
        </div>
      </div>
      {copied ? (
        <p
          role="status"
          data-testid="toast"
          className="fixed bottom-24 right-4 z-[var(--z-toast)] flex items-center gap-2 rounded-md border border-success/40 bg-surface px-4 py-3 text-sm font-medium text-ink shadow-e2 lg:bottom-6"
        >
          <Check aria-hidden="true" className="size-4 text-success" strokeWidth={1.75} />
          {messages['detail.copied']}
        </p>
      ) : null}
    </>
  );
}
