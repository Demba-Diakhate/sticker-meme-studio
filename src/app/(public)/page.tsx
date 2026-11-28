import Link from 'next/link';
import { ArrowRight, Image, Layers3, Share2 } from 'lucide-react';

const FEATURES = [
  {
    icon: Layers3,
    title: 'Éditeur libre',
    description:
      'Texte, images, formes et calques dans un canvas unique, pour memes comme pour stickers.',
  },
  {
    icon: Image,
    title: 'Fond transparent',
    description:
      'Export PNG transparent, y compris le format 512 × 512 attendu par WhatsApp.',
  },
  {
    icon: Share2,
    title: 'Publication instantanée',
    description:
      'Publiez, partagez un lien et téléchargez vos créations depuis la bibliothèque publique.',
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-300">
            Studio créatif
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight text-white sm:text-6xl">
            Vos memes et stickers,{' '}
            <span className="text-violet-400">créés en quelques clics.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
            Un éditeur graphique dans le navigateur, des projets sauvegardés et une
            bibliothèque publique pour partager vos créations.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500"
            >
              Commencer gratuitement <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center rounded-xl bg-white/10 px-6 py-3 font-semibold text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/15"
            >
              Explorer la bibliothèque
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-violet-600/20 text-violet-300">
                <Icon aria-hidden className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
