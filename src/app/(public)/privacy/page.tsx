export const metadata = { title: 'Confidentialité' };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Politique de confidentialité</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        Ce document sera finalisé avant la mise en production. Les données de compte sont
        hébergées par Supabase Auth ; les projets privés sont protégés par les politiques
        Row Level Security et les fichiers publics sont servis depuis des buckets dédiés.
      </p>
    </main>
  );
}
