export const metadata = { title: 'Stickers' };

export default function StickersPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <p className="text-xs uppercase tracking-widest text-violet-300">Stickers</p>
      <h1 className="mt-2 text-4xl font-bold text-white">Stickers publiés</h1>
      <p className="mt-3 text-sm text-slate-300">
        Cette page affichera les stickers publics à la Phase 5.
      </p>
      <div className="mt-10 rounded-2xl border border-dashed border-white/15 bg-white/5 p-12 text-center text-sm text-slate-300">
        Aucun sticker publié pour le moment.
      </div>
    </main>
  );
}
