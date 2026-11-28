export const metadata = { title: 'Droits d’auteur' };

export default function CopyrightPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Droits d’auteur</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        Ce document sera finalisé avant la mise en production. Les utilisateurs ne doivent
        publier que des contenus qu’ils ont le droit de diffuser. Une procédure de
        réclamation sera mise en place avec le tableau de bord de modération.
      </p>
    </main>
  );
}
