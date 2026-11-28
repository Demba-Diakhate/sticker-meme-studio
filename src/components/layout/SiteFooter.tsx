import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 mt-20">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} Meme &amp; Sticker Studio</p>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-4">
          <Link href="/terms" className="hover:text-white">
            Conditions d’utilisation
          </Link>
          <Link href="/privacy" className="hover:text-white">
            Confidentialité
          </Link>
          <Link href="/copyright" className="hover:text-white">
            Droits d’auteur
          </Link>
        </nav>
      </div>
    </footer>
  );
}
