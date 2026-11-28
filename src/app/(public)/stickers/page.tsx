import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LibraryHeader } from '@/components/library/LibraryHeader';

export const metadata = { title: 'Stickers' };

export default function StickersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-16 sm:px-6">
      <LibraryHeader
        eyebrow="Stickers"
        title="Stickers publiés"
        description="Découvrez les stickers partagés par la communauté, avec leurs catégories et leurs modèles actifs."
      />
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement de la bibliothèque…</p>}>
        <LibraryBrowser mode="sticker" searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
