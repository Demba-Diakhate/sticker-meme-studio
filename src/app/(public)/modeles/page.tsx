import { Suspense } from 'react';
import { LibraryHeader } from '@/components/library/LibraryHeader';
import { TemplateGallery } from '@/components/library/TemplateGallery';
import { messages } from '@/config/messages.fr.ts';

export const metadata = {
  title: 'Modèles de memes et de stickers',
  description: messages['gallery.subtitle'],
};

function GallerySkeleton() {
  return (
    <div className="columns-2 gap-2 md:columns-3 md:gap-4 min-[1024px]:columns-4 min-[1440px]:columns-5">
      {Array.from({ length: 12 }, (_, index) => (
        <div
          key={index}
          className="mb-2 h-64 animate-pulse rounded-xl bg-gray-100 sm:mb-4"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export default function ModelsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto max-w-[1200px] space-y-8 px-4 py-10 sm:px-6 sm:py-16">
      <LibraryHeader
        eyebrow={messages['nav.models']}
        title={messages['gallery.title']}
        description={messages['gallery.subtitle']}
      />
      <Suspense fallback={<GallerySkeleton />}>
        <TemplateGallery searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
