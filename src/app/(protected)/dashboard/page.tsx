import { Suspense } from 'react';
import Link from 'next/link';
import { io } from 'next/cache';
import { ArrowRight } from 'lucide-react';
import { ProtectedPage } from '@/components/layout/ProtectedPage';
import { ProjectGrid } from '@/components/projects/ProjectGrid';
import { getServerAuth } from '@/features/projects/server-auth';
import { listProjects } from '@/features/projects/service';
import type { ProjectSummary } from '@/features/projects/types';
import { isSupabaseConfigured } from '@/lib/supabase/config';

const ACTIONS = [
  {
    href: '/editor/meme',
    title: 'Créer un meme',
    description: 'Choisissez un format, ajoutez vos images et votre texte.',
  },
  {
    href: '/editor/sticker',
    title: 'Créer un sticker',
    description: 'Travaillez sur un fond transparent et exportez en PNG.',
  },
  {
    href: '/my-creations',
    title: 'Mes créations',
    description: 'Retrouvez vos projets enregistrés.',
  },
];

async function RecentProjects() {
  if (!isSupabaseConfigured()) return null;
  // La session et la lecture Supabase dépendent de la requête : io() les exclut du prerender.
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
      projects={projects.slice(0, 3)}
      emptyMessage="Aucun projet enregistré. Créez un meme ou un sticker pour commencer."
    />
  );
}

export default function DashboardPage() {
  return (
    <ProtectedPage
      title="Tableau de bord"
      description="Votre espace de création."
    >
      {!isSupabaseConfigured() ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          Supabase n’est pas encore configuré. Copiez `.env.example` vers `.env.local`
          et renseignez les variables pour activer la connexion et la sauvegarde.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="group rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:border-violet-500/50 hover:bg-white/10"
          >
            <h2 className="text-lg font-bold text-white">{action.title}</h2>
            <p className="mt-2 text-sm text-slate-300">{action.description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-violet-300">
              Ouvrir <ArrowRight aria-hidden className="size-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">Projets récents</h2>
            <p className="mt-1 text-sm text-slate-400">Vos trois derniers projets enregistrés.</p>
          </div>
          <Link href="/my-creations" className="text-sm font-semibold text-violet-300 hover:text-violet-200">
            Tout voir
          </Link>
        </div>
        <Suspense fallback={<p className="text-sm text-slate-500">Chargement des projets…</p>}>
          <RecentProjects />
        </Suspense>
      </section>
    </ProtectedPage>
  );
}
