import { ProtectedPage } from '@/components/layout/ProtectedPage';

export default function MyCreationsPage() {
  return (
    <ProtectedPage
      title="Mes créations"
      description="La liste de vos projets sauvegardés sera affichée ici après la Phase 4."
    >
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-sm text-slate-300">
        Aucun projet affiché pour l’instant. La gestion des projets arrive avec le moteur
        de sauvegarde.
      </div>
    </ProtectedPage>
  );
}
