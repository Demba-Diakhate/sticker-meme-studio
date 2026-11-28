import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ProtectedPage } from '@/components/layout/ProtectedPage';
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
    </ProtectedPage>
  );
}
