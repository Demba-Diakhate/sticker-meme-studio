import Link from 'next/link';
import { Sparkles } from 'lucide-react';

const LINKS = [
  { href: '/explore', label: 'Explorer' },
  { href: '/memes', label: 'Memes' },
  { href: '/stickers', label: 'Stickers' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-white">
          <span className="grid size-9 place-items-center rounded-xl bg-violet-600">
            <Sparkles aria-hidden className="size-5" />
          </span>
          <span className="text-sm sm:text-base">Meme &amp; Sticker Studio</span>
        </Link>

        <nav aria-label="Navigation principale" className="flex items-center gap-1 sm:gap-3">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white sm:block"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Connexion
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Créer un compte
          </Link>
        </nav>
      </div>
    </header>
  );
}
