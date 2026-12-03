import { Suspense } from 'react';
import { LibraryBrowser } from '@/components/library/LibraryBrowser';
import { LibraryHeader } from '@/components/library/LibraryHeader';
import { messages } from '@/config/messages.fr.ts';

export const metadata = { title: 'Stickers' };

export default function StickersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-16 sm:px-6">
      <LibraryHeader
        eyebrow={messages['library.header.stickers']}
        title={messages['library.header.stickersTitle']}
        description={messages['library.header.stickersDescription']}
      />
      <Suspense fallback={<p className="text-sm text-muted">{messages['library.loading']}</p>}>
        <LibraryBrowser mode="sticker" searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
