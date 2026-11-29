import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { FolderOpen, Heart, LayoutDashboard, Shapes, Sparkles } from 'lucide-react';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { requireUser } from '@/features/auth/session';

const LINKS = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/editor/meme', label: 'Meme Maker', icon: Sparkles },
  { href: '/editor/sticker', label: 'Sticker Maker', icon: Shapes },
  { href: '/my-creations', label: 'Mes créations', icon: FolderOpen },
  { href: '/favorites', label: 'Favoris', icon: Heart },
];

async function SessionStatus() {
  const user = await requireUser();
  return <span className="truncate text-xs text-slate-500">{user.email ?? user.id}</span>;
}

type EditorShellProps = {
  title: string;
  description: string;
  activeHref: string;
  children: ReactNode;
};

/**
 * Coque dédiée aux éditeurs : en-tête compact et zone de travail pleine hauteur.
 * La session reste isolée dans une frontière Suspense, comme sur les autres
 * pages privées, afin de respecter Cache Components.
 */
export function EditorShell({ title, description, activeHref, children }: EditorShellProps) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-slate-950 text-slate-100 lg:h-screen lg:overflow-hidden">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/95 backdrop-blur lg:h-16">
        <div className="flex h-full flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-4">
          <Link
            href="/"
            aria-label="Retour à l’accueil"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-600 text-sm font-black text-white shadow-lg shadow-violet-950/50 transition hover:bg-violet-500"
          >
            MS
          </Link>

          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
              Studio
            </p>
            <h1 className="truncate text-lg font-bold leading-tight text-white sm:text-xl">
              {title}
            </h1>
          </div>

          <div className="hidden min-w-0 xl:block">
            <Suspense fallback={<span className="text-xs text-slate-500">Session…</span>}>
              <SessionStatus />
            </Suspense>
          </div>

          <nav
            aria-label="Navigation privée"
            className="ml-auto hidden items-center gap-0.5 md:flex"
          >
            {LINKS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === activeHref ? 'page' : undefined}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className="hidden lg:inline">{label}</span>
              </Link>
            ))}
            <SignOutButton />
          </nav>

          <details className="relative ml-auto md:hidden">
            <summary className="cursor-pointer list-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200">
              Navigation
            </summary>
            <nav
              aria-label="Navigation privée mobile"
              className="absolute right-3 top-full mt-2 w-56 rounded-xl border border-white/10 bg-slate-900 p-2 shadow-2xl"
            >
              {LINKS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              ))}
              <div className="mt-1 border-t border-white/10 pt-1">
                <SignOutButton />
              </div>
            </nav>
          </details>
        </div>
      </header>

      <p className="sr-only">{description}</p>
      <div className="flex min-h-0 flex-1 flex-col lg:h-[calc(100vh-4rem)]">{children}</div>
    </div>
  );
}
