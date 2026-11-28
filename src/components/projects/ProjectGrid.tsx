'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ProjectSummary } from '@/features/projects/types';

type ProjectGridProps = {
  projects: ProjectSummary[];
  showDelete?: boolean;
  emptyMessage?: string;
};

function formatDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(date);
}

export function ProjectGrid({
  projects,
  showDelete = false,
  emptyMessage = 'Aucun projet enregistré pour le moment.',
}: ProjectGridProps) {
  const router = useRouter();
  const [deletedIds, setDeletedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const items = projects.filter((project) => !deletedIds.has(project.id));

  async function handleDelete(project: ProjectSummary) {
    if (!window.confirm(`Supprimer « ${project.title} » et ses ressources ?`)) return;
    setDeletingId(project.id);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message =
          typeof data === 'object' && data !== null && typeof (data as { error?: unknown }).error === 'string'
            ? (data as { error: string }).error
            : 'Suppression impossible.';
        setError(message);
        return;
      }
      setDeletedIds((current) => new Set(current).add(project.id));
      router.refresh();
    } catch {
      setError('Suppression impossible.');
    } finally {
      setDeletingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-10 text-center text-sm text-slate-300">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((project) => (
          <li
            key={project.id}
            className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition hover:border-violet-500/50"
          >
            <Link href={`/editor/${project.type}?project=${project.id}`} className="block">
              <div className="aspect-video bg-slate-950/70">
                {project.thumbnailUrl ? (
                  // Route privée authentifiée : next/image contournerait les cookies de session.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.thumbnailUrl}
                    alt={`Aperçu de ${project.title}`}
                    loading="lazy"
                    className="size-full object-contain"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs uppercase tracking-widest text-slate-500">
                    Sans aperçu
                  </div>
                )}
              </div>
              <div className="space-y-1 p-4">
                <p className="text-xs uppercase tracking-widest text-violet-300">
                  {project.type === 'meme' ? 'Meme' : 'Sticker'}
                </p>
                <h2 className="truncate text-base font-semibold text-white">{project.title}</h2>
                <p className="text-xs text-slate-400">{formatDate(project.updatedAt ?? project.createdAt)}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-300">
                  Ouvrir <ArrowRight aria-hidden className="size-3" />
                </span>
              </div>
            </Link>
            {showDelete ? (
              <div className="border-t border-white/10 p-3">
                <Button
                  variant="ghost"
                  fullWidth
                  disabled={deletingId === project.id}
                  onClick={() => void handleDelete(project)}
                  aria-label={`Supprimer ${project.title}`}
                >
                  <Trash2 className="size-4" /> {deletingId === project.id ? 'Suppression…' : 'Supprimer'}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
