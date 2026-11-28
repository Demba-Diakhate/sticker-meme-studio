import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-violet-300">404</p>
        <h1 className="mt-2 text-3xl font-bold text-white">Page introuvable</h1>
        <p className="mt-3 text-sm text-slate-300">
          Le lien demandé n’existe pas ou la création n’est plus disponible.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
        >
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}
