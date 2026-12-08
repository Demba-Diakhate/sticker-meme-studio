import { SITE_NAME } from '@/config/site.ts';

export const metadata = { title: 'Mentions légales' };

export default function LegalNoticePage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">Mentions légales</h1>
      <div className="space-y-4 text-base leading-relaxed text-muted">
        <p>
          {SITE_NAME} est un outil en ligne qui permet de créer des memes et des stickers
          dans le navigateur, puis de les télécharger.
        </p>
        <p>
          Les créations et les images importées restent la propriété de leurs auteurs.
          Vous êtes responsable des contenus que vous créez et partagez : veillez à ne
          diffuser que des contenus dont vous détenez les droits.
        </p>
        <p>
          Les hébergements techniques sont assurés par les prestataires utilisés pour la
          base de données, le stockage et la diffusion du site. En cas de contenu
          problématique, utilisez la page de signalement prévue à cet effet.
        </p>
      </div>
    </main>
  );
}
