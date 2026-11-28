import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LibraryHeader } from '@/components/library/LibraryHeader';

export const metadata = { title: 'Explorer' };

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-16 sm:px-6">
      <LibraryHeader
        eyebrow="Bibliothèque"
        title="Explorer les créations"
        description="Recherchez parmi les memes et stickers publiés, filtrez par catégorie et triez les résultats."
      />
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement de la bibliothèque…</p>}>
        <LibraryBrowser mode="explore" searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
