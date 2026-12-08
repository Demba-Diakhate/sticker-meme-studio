import { SITE_NAME } from '@/config/site.ts';

export const metadata = { title: 'À propos' };

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-ink">À propos</h1>
      <div className="space-y-4 text-base leading-relaxed text-muted">
        <p>
          {SITE_NAME} est un atelier de création en ligne dédié aux memes et aux
          stickers : formats prêts à l’emploi, texte stylisé, formes, import
          d’images et export pour messagerie.
        </p>
        <p>
          L’objectif est simple : ouvrir l’éditeur, préparer un visuel en quelques
          secondes et le télécharger, sans étape superflue.
        </p>
      </div>
    </main>
  );
}
