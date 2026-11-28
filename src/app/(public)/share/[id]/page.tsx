import { Suspense } from 'react';

type SharePageProps = { params: Promise<{ id: string }> };

async function ShareId({ params }: SharePageProps) {
  const { id } = await params;

  return (
    <>
      <h1 className="mt-2 text-3xl font-bold text-white">Création {id}</h1>
      <p className="mt-3 text-sm text-slate-300">
        La page publique avec métadonnées Open Graph sera générée à la Phase 6.
      </p>
    </>
  );
}

export default function SharePage({ params }: SharePageProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-xs uppercase tracking-widest text-violet-300">Partage</p>
      <Suspense fallback={<p className="mt-2 text-slate-400">Chargement…</p>}>
        <ShareId params={params} />
      </Suspense>
    </main>
  );
}
