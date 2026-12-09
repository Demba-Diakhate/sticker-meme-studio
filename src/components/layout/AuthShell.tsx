import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { SITE_NAME } from '@/config/site.ts';

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

/**
 * Coque des pages d’authentification, alignée sur la charte du site public
 * (thème clair en tokens, logo framboise comme le SiteHeader).
 */
export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-10 sm:py-16">
      <Link
        href="/"
        aria-label={messages['site.logo']}
        className="mb-8 inline-flex min-h-11 items-center gap-2 font-bold text-ink"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-on-brand">
          <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </span>
        <span className="truncate text-md">{SITE_NAME}</span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-e2 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
          {messages['auth.eyebrow']}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">{title}</h1>
        <p className="mt-2 text-md leading-relaxed text-muted">{description}</p>

        <div className="mt-6">{children}</div>

        {footer ? (
          <div className="mt-6 border-t border-line pt-4 text-sm text-muted">{footer}</div>
        ) : null}
      </div>
    </main>
  );
}
