import Link from 'next/link';
import { message, messages } from '@/config/messages.fr.ts';

// Valeur figée dans le shell statique : new Date() est interdit en prerender
// avec Cache Components. Mettre à jour lors du changement d'année si besoin.
const COPYRIGHT_YEAR = 2026;

const COLUMNS = [
  {
    title: messages['footer.product'],
    links: [
      { href: '/modeles', label: messages['footer.modelsLink'] },
      { href: '/stickers', label: messages['footer.stickersLink'] },
      { href: '/editeur', label: messages['footer.createLink'] },
    ],
  },
  {
    title: messages['footer.resources'],
    links: [
      { href: '/explore', label: messages['footer.exploreLink'] },
      { href: '/memes', label: messages['filter.memes'] },
      { href: '/modeles', label: messages['nav.models'] },
    ],
  },
  {
    title: messages['footer.legal'],
    links: [
      { href: '/mentions-legales', label: messages['footer.legalNotice'] },
      { href: '/confidentialite', label: messages['footer.privacy'] },
      { href: '/a-propos', label: messages['footer.about'] },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-gray-50 text-ink dark:bg-gray-900">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <section key={column.title} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                {column.title}
              </h2>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <Link href={link.href} className="text-sm hover:text-primary hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted">
          {message('footer.copyright', { year: COPYRIGHT_YEAR })}
        </p>
      </div>
    </footer>
  );
}
