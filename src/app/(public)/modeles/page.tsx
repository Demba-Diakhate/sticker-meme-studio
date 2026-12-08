import { LibraryHeader } from '@/components/library/LibraryHeader';
import { TemplateGallery } from '@/components/library/TemplateGallery';
import { messages } from '@/config/messages.fr.ts';

export const metadata = {
  title: 'Modèles de memes et de stickers',
  description: messages['gallery.subtitle'],
};

// Route bloquante : la page par défaut (sans paramètres) est prérendue avec
// les cartes du catalogue statique dans le HTML initial.
export const instant = false;

/**
 * La galerie lit le catalogue statique côté serveur : les cartes sont dans
 * le HTML initial, sans squelette de chargement côté navigateur.
 */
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
      <TemplateGallery searchParams={searchParams} />
    </main>
  );
}
