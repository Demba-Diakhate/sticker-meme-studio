import { ProtectedPage } from '@/components/layout/ProtectedPage';

export default function FavoritesPage() {
  return (
    <ProtectedPage
      title="Favoris"
      description="Vos créations favorites seront disponibles ici après la Phase 7."
    >
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-sm text-slate-300">
        Vous n’avez pas encore ajouté de favori.
      </div>
    </ProtectedPage>
  );
}
