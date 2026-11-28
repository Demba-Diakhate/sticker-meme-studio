import { Suspense } from 'react';
import { io } from 'next/cache';
import { ProtectedPage } from '@/components/layout/ProtectedPage';
import { ProjectGrid } from '@/components/projects/ProjectGrid';
import { getServerAuth } from '@/features/projects/server-auth';
import { listProjects } from '@/features/projects/service';
import type { ProjectSummary } from '@/features/projects/types';
import { isSupabaseConfigured } from '@/lib/supabase/config';

async function ProjectList() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
        Supabase n’est pas configuré : la sauvegarde des projets est indisponible.
      </div>
    );
  }

  await io();
  const ctx = await getServerAuth();
  if (!ctx) return null;

  let projects: ProjectSummary[];
  try {
    projects = await listProjects(ctx);
  } catch {
    return (
      <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
        La liste des projets est momentanément indisponible.
      </p>
    );
  }

  return (
    <ProjectGrid
      projects={projects}
      showDelete
      emptyMessage="Aucun projet enregistré. Enregistrez un projet depuis l’éditeur pour le retrouver ici."
    />
  );
}

export default function MyCreationsPage() {
  return (
    <ProtectedPage
      title="Mes créations"
      description="Retrouvez, ouvrez et supprimez vos projets enregistrés."
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Chargement des projets…</p>}>
        <ProjectList />
      </Suspense>
    </ProtectedPage>
  );
}
