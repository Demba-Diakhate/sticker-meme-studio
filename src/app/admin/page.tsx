import { Suspense } from 'react';
import { io } from 'next/cache';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getAdminContext } from '@/features/auth/admin';
import { requireAdmin } from '@/features/auth/session';
import { CreationError } from '@/features/creations/service';
import { listAdminReports, listModerationLogs } from '@/features/moderation/service';

export const metadata = { title: 'Administration' };

async function AdminContent() {
  // La validation du JWT par le SDK Supabase lit l'heure courante : io() exclut
  // ce bloc du prerender quand Cache Components est activé.
  await io();
  const admin = await requireAdmin();
  const ctx = await getAdminContext();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-violet-300">Administration</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Modération</h1>
        <p className="mt-2 text-sm text-slate-300">
          Connecté avec les droits administrateur ({admin.email ?? admin.id}).
        </p>
      </div>

      {!ctx ? (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          Droits administrateur non vérifiables.
        </p>
      ) : (
        <AdminData ctx={ctx} />
      )}
    </div>
  );
}

async function AdminData({ ctx }: { ctx: NonNullable<Awaited<ReturnType<typeof getAdminContext>>> }) {
  let reports: Awaited<ReturnType<typeof listAdminReports>> = [];
  let logs: Awaited<ReturnType<typeof listModerationLogs>> = [];
  let errorMessage: string | null = null;
  try {
    [reports, logs] = await Promise.all([listAdminReports(ctx), listModerationLogs(ctx)]);
  } catch (error) {
    if (!(error instanceof CreationError)) throw error;
    errorMessage = error.message;
  }

  if (errorMessage) {
    return (
      <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
        {errorMessage}
      </p>
    );
  }
  return <AdminDashboard reports={reports} logs={logs} />;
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
