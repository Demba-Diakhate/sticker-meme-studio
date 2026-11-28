import { ProtectedPage } from '@/components/layout/ProtectedPage';

export const metadata = { title: 'Sticker Maker' };

export default function StickerEditorPage() {
  return (
    <ProtectedPage
      title="Sticker Maker"
      description="L’éditeur graphique sera chargé ici à la Phase 2."
    >
      <div className="rounded-2xl border border-dashed border-violet-500/30 bg-violet-500/5 p-10 text-center text-sm text-slate-300">
        Le canvas Fabric.js n’est pas encore intégré. Cette route privée est opérationnelle.
      </div>
    </ProtectedPage>
  );
}
