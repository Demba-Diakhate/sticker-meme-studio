import { Suspense, type ReactNode } from 'react';
import { requireUser } from '@/features/auth/session';
import { DashboardShell } from './DashboardShell';

async function SessionStatus() {
  const user = await requireUser();
  return (
    <p className="text-sm text-slate-400">
      Connecté en tant que <span className="text-slate-200">{user.email ?? user.id}</span>
    </p>
  );
}

type ProtectedPageProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

/**
 * Coque commune des pages privées. La lecture de session est isolée dans une
 * frontière Suspense, obligatoire avec Cache Components activé.
 */
export function ProtectedPage({ title, description, children }: ProtectedPageProps) {
  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-violet-300">Espace privé</p>
          <h1 className="mt-1 text-3xl font-bold text-white">{title}</h1>
          <p className="mt-2 text-sm text-slate-300">{description}</p>
          <div className="mt-3">
            <Suspense fallback={<p className="text-sm text-slate-500">Vérification de la session…</p>}>
              <SessionStatus />
            </Suspense>
          </div>
        </div>
        {children}
      </div>
    </DashboardShell>
  );
}
