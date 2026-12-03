import type { ReactNode } from 'react';
import Link from 'next/link';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { SITE_NAME } from '@/config/site.ts';

const LINKS = [
  { href: '/dashboard', label: 'Tableau de bord' },
  { href: '/editor/meme', label: 'Meme Maker' },
  { href: '/editor/sticker', label: 'Sticker Maker' },
  { href: '/my-creations', label: 'Mes créations' },
  { href: '/favorites', label: 'Favoris' },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950">
      <header className="border-b border-white/10 bg-slate-900/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="font-bold text-white">
            {SITE_NAME}
          </Link>
          <div className="flex flex-wrap items-center gap-1">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                {link.label}
              </Link>
            ))}
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</main>
    </div>
  );
}
