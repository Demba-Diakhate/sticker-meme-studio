'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { message, messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { useDebouncedValue } from '@/hooks/use-debounced-value.ts';
import type { ProjectDetail, ProjectSummary } from '@/features/projects/types.ts';
import { PanelEmpty, PanelError, PanelSearch } from './PanelParts';

type ProjectsPanelProps = {
  editor: EditorApi;
  activeProjectId: string | null;
  onTitleChange: (title: string) => void;
  onActiveProjectChange: (id: string | null) => void;
  onNotice: (messageText: string) => void;
  onNewDesign: () => void;
};

export function ProjectsPanel({
  editor,
  activeProjectId,
  onTitleChange,
  onActiveProjectChange,
  onNotice,
  onNewDesign,
}: ProjectsPanelProps) {
  const [items, setItems] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [attempt, setAttempt] = useState(0);
  const debouncedQuery = useDebouncedValue(query);

  useEffect(() => {
    let active = true;
    fetch('/api/projects', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('projects');
        return response.json() as Promise<{ projects: ProjectSummary[] }>;
      })
      .then((payload) => {
        if (active) setItems(payload.projects);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const filtered = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    return needle
      ? items.filter((item) => item.title.toLocaleLowerCase('fr').includes(needle))
      : items;
  }, [debouncedQuery, items]);

  async function open(project: ProjectSummary) {
    try {
      const response = await fetch(`/api/projects/${project.id}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('project');
      const payload = (await response.json()) as { project: ProjectDetail };
      await editor.loadDocument(payload.project.canvasData);
      onTitleChange(payload.project.title);
      onActiveProjectChange(project.id);
      onNotice(messages['resume.continue']);
    } catch {
      onNotice(messages['error.projectLoad']);
    }
  }

  async function rename(project: ProjectSummary) {
    const title = renameValue.trim();
    if (!title) return;
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!response.ok) throw new Error('rename');
      setItems((current) =>
        current.map((item) =>
          item.id === project.id ? { ...item, title, updatedAt: new Date().toISOString() } : item
        )
      );
      if (activeProjectId === project.id) onTitleChange(title);
      onNotice(messages['projects.updated']);
    } catch {
      onNotice(messages['panel.error']);
    } finally {
      setRenaming(null);
    }
  }

  async function remove(project: ProjectSummary) {
    if (!window.confirm(message('projects.confirmDelete', { name: project.title }))) return;
    try {
      const response = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (!response.ok && response.status !== 404) throw new Error('delete');
      setItems((current) => current.filter((item) => item.id !== project.id));
      if (activeProjectId === project.id) onActiveProjectChange(null);
      onNotice(messages['projects.deleted']);
    } catch {
      onNotice(messages['panel.error']);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          className="h-11 flex-1"
          onClick={() => {
            onNewDesign();
            onActiveProjectChange(null);
          }}
        >
          <FolderPlus aria-hidden="true" className="h-4 w-4" />
          {messages['create.title']}
        </Button>
      </div>
      <PanelSearch label={messages['search.projects']} value={query} onChange={setQuery} />

      {error ? (
        <PanelError
          onRetry={() => {
            setLoading(true);
            setError(false);
            setAttempt((value) => value + 1);
          }}
        />
      ) : null}
      {!error && loading ? (
        <p role="status" className="text-sm text-muted">
          {messages['common.loading']}
        </p>
      ) : null}
      {!error && !loading && filtered.length === 0 ? (
        <PanelEmpty query={debouncedQuery} empty={messages['projects.empty']} />
      ) : null}

      {!error && !loading && filtered.length > 0 ? (
        <ul className="space-y-2">
          {filtered.map((project) => (
            <li key={project.id} className="rounded-lg border border-line bg-surface p-3">
              {renaming === project.id ? (
                <div className="space-y-2">
                  <Field
                    label={messages['projects.rename']}
                    name={`rename-${project.id}`}
                    value={renameValue}
                    maxLength={80}
                    onChange={(event) => setRenameValue(event.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button className="h-9 flex-1" onClick={() => void rename(project)}>
                      {messages['common.save']}
                    </Button>
                    <Button variant="ghost" className="h-9" onClick={() => setRenaming(null)}>
                      {messages['common.cancel']}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-hover">
                      {project.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={project.thumbnailUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <FolderPlus aria-hidden="true" className="h-5 w-5 text-muted" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink" title={project.title}>
                        {project.title}
                      </p>
                      <p className="text-2xs text-muted">
                        {(project.updatedAt ?? project.createdAt).slice(0, 10)}
                      </p>
                      {activeProjectId === project.id ? (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-2xs text-primary">
                          <Check aria-hidden="true" className="h-3 w-3" />
                          {messages['projects.openBadge']}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Button variant="secondary" className="h-9 flex-1" onClick={() => void open(project)}>
                      {messages['resume.continue']}
                    </Button>
                    <Button
                      variant="icon"
                      aria-label={`${messages['projects.rename']} ${project.title}`}
                      onClick={() => {
                        setRenaming(project.id);
                        setRenameValue(project.title);
                      }}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="icon"
                      aria-label={`${messages['common.delete']} ${project.title}`}
                      onClick={() => void remove(project)}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
