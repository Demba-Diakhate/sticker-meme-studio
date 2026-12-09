import Link from 'next/link';
import { ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { messages } from '@/config/messages.fr.ts';
import { SITE_NAME } from '@/config/site.ts';
import { cn } from '@/lib/utils/cn';

const NAV_LINKS = [
  { href: '/admin', labelKey: 'admin.title', current: true },
  { href: '/editeur?format=meme-carre', labelKey: 'admin.navEditor', current: false },
  { href: '/dashboard', labelKey: 'admin.navDashboard', current: false },
  { href: '/', labelKey: 'admin.navHome', current: false },
] as const;

/**
 * Coque dédiée à la page d’administration : thème clair en tokens, en-tête
 * collant et navigation active, sans modifier la coque du dashboard utilisateur.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-app text-ink">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[var(--z-modal)] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-e2"
      >
        {messages['admin.skipToContent']}
      </a>

      <header className="sticky top-0 z-[var(--z-header)] border-b border-line bg-surface">
        <div className="mx-auto flex h-[var(--site-header-h)] max-w-[1200px] items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            aria-label={messages['site.logo']}
            className="inline-flex min-h-11 min-w-0 items-center gap-2 font-bold text-ink"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-on-brand">
              <Sparkles aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <span className="hidden truncate text-md sm:inline">{SITE_NAME}</span>
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full bg-primary-tint px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-700 md:inline-flex">
            <ShieldCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {messages['admin.eyebrow']}
          </span>

          <nav aria-label={messages['admin.nav']} className="ml-auto flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.current ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-md px-3 text-base font-medium hover:bg-surface-hover',
                  link.current ? 'bg-primary-tint text-brand-700' : 'text-ink',
                )}
              >
                {messages[link.labelKey]}
              </Link>
            ))}
            <SignOutButton />
          </nav>
        </div>
      </header>

      <main id="admin-main" className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
