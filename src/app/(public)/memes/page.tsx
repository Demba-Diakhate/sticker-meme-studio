import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LibraryHeader } from '@/components/library/LibraryHeader';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: 'Memes' };

export default function MemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-16 sm:px-6">
      <LibraryHeader
        eyebrow={messages['library.header.memes']}
        title={messages['library.header.memesTitle']}
        description={messages['library.header.memesDescription']}
      />
      <Suspense fallback={<p className="text-sm text-muted">{messages['library.loading']}</p>}>
        <LibraryBrowser mode="meme" searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
