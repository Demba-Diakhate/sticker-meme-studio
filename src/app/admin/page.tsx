import { Suspense } from 'react';
import { io } from 'next/cache';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { requireAdmin } from '@/features/auth/session';

export const metadata = { title: 'Administration' };

async function AdminContent() {
  // La validation du JWT par le SDK Supabase lit l'heure courante : io() exclut
  // ce bloc du prerender quand Cache Components est activé.
  await io();
  const admin = await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-violet-300">Administration</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Modération</h1>
        <p className="mt-2 text-sm text-slate-300">
          Connecté avec les droits administrateur ({admin.email ?? admin.id}).
        </p>
      </div>
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-sm text-slate-300">
        Le tableau de bord de modération sera intégré à la Phase 7.
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <DashboardShell>
      <Suspense fallback={<p className="text-sm text-slate-500">Vérification des droits…</p>}>
        <AdminContent />
      </Suspense>
    </DashboardShell>
  );
}
