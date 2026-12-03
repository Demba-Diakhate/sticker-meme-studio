'use client';

import { useEffect, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import type { EditorApi } from '@/hooks/use-editor';
import type { ProjectDetail } from '@/features/projects/types';
import type { EditorMode } from '@/types/editor';

function errorMessage(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) return null;
  const error = (data as { error?: unknown }).error;
  return typeof error === 'string' ? error : null;
}

type SaveDialogProps = {
  editor: EditorApi;
  mode: EditorMode;
  initialProjectId?: string | null;
  initialTitle?: string;
  skipUrlLoad?: boolean;
};

export function SaveDialog({
  editor,
  mode,
  initialProjectId = null,
  initialTitle,
  skipUrlLoad = false,
}: SaveDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initialTitle ?? (mode === 'meme' ? 'Mon meme' : 'Mon sticker'));
  const [projectId, setProjectId] = useState(initialProjectId);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingProject, setPendingProject] = useState<ProjectDetail | null>(null);
  const loaded = useRef(false);
  const { exportDocument, exportImage, loadDocument, snapshot } = editor;

  useEffect(() => {
    if (skipUrlLoad) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get('project') ?? params.get('p');
    if (!id) return;

    void (async () => {
      // Diffère la mise à jour d'état hors du corps synchrone de l'effet.
      await Promise.resolve();
      setProjectId(id);
      try {
        const response = await fetch(`/api/projects/${encodeURIComponent(id)}`);
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          setMessage(errorMessage(data) ?? 'Projet impossible à charger.');
          return;
        }
        const project = (data as { project: ProjectDetail }).project;
        if (project.canvasData.mode !== mode) {
          setMessage('Ce projet n’utilise pas le même éditeur.');
          return;
        }
        setPendingProject(project);
        setTitle(project.title);
      } catch {
        setMessage('Projet impossible à charger.');
      }
    })();
  }, [mode, skipUrlLoad]);

  useEffect(() => {
    if (!snapshot.ready || !pendingProject || loaded.current) return;
    loaded.current = true;
    void loadDocument(pendingProject.canvasData).then(() => {
      setMessage('Projet chargé. Vous pouvez le modifier puis l’enregistrer.');
    });
  }, [loadDocument, pendingProject, snapshot.ready]);

  // Ctrl/⌘+S neutralisé par l'éditeur : ouvre la sauvegarde au lieu du navigateur.
  useEffect(() => {
    const openSave = () => setOpen(true);
    window.addEventListener('editor:save', openSave);
    return () => window.removeEventListener('editor:save', openSave);
  }, []);

  async function handleSave() {
    if (busy) return;
    if (!snapshot.ready) {
      setMessage('Le canvas n’est pas prêt.');
      return;
    }

    const document = exportDocument();
    if (!document) {
      setMessage('Document impossible à exporter.');
      return;
    }
    const thumbnail = exportImage({
      format: 'png',
      multiplier: 0.25,
      transparent: mode === 'sticker',
    });
    if (!thumbnail) {
      setMessage('Miniature impossible à générer.');
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const body = {
        title,
        canvasData: document,
        thumbnail,
      };
      const response = await fetch(projectId ? `/api/projects/${projectId}` : '/api/projects', {
        method: projectId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectId ? body : { ...body, type: mode }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setMessage(errorMessage(data) ?? 'Enregistrement impossible.');
        return;
      }

      const saved = (data as { project: ProjectDetail }).project;
      setProjectId(saved.id);
      window.history.replaceState(null, '', `${window.location.pathname}?project=${saved.id}`);
      setMessage('Projet enregistré.');
    } catch {
      setMessage('Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  }

  function handleNewProject() {
    setProjectId(null);
    setPendingProject(null);
    loaded.current = false;
    setTitle(mode === 'meme' ? 'Mon meme' : 'Mon sticker');
    setMessage('Nouveau projet : enregistrez pour créer une sauvegarde.');
    window.history.replaceState(null, '', `/editor/${mode}`);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={projectId ? 'Mettre à jour le projet' : 'Enregistrer le projet'}
      description="Le document et une miniature privée sont sauvegardés sur votre compte."
      footer={
        <>
          {projectId ? (
            <Button variant="ghost" onClick={handleNewProject}>
              Nouveau projet
            </Button>
          ) : null}
          <Button onClick={() => void handleSave()} disabled={busy || !title.trim()} loading={busy}>
            <Save className="size-4" /> Enregistrer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="Titre du projet"
          name="project-title"
          value={title}
          maxLength={150}
          onChange={(event) => setTitle(event.target.value)}
          hint="150 caractères maximum."
        />

        {message ? (
          <p role="status" aria-live="polite" className="text-sm text-muted">
            {message}
          </p>
        ) : null}
        {snapshot.error ? (
          <p role="alert" className="text-sm text-danger">
            {snapshot.error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
