import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LibraryHeader } from '@/components/library/LibraryHeader';

export const metadata = { title: 'Memes' };

export default function MemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-16 sm:px-6">
      <LibraryHeader
        eyebrow="Memes"
        title="Memes publiés"
        description="Parcourez les memes partagés par la communauté, filtrez par catégorie et découvrez les modèles actifs."
      />
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement de la bibliothèque…</p>}>
        <LibraryBrowser mode="meme" searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
