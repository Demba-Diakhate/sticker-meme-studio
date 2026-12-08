'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { EditorLayout } from '@/components/editor/EditorLayout';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { messages } from '@/config/messages.fr.ts';
import type { EditorTab } from '@/features/editor/ui-store.ts';
import type { ProjectSummary } from '@/features/projects/types';
import type { TemplateItem } from '@/features/library/types';
import { LOCAL_DRAFT_PROJECT_ID, readDraft } from '@/hooks/use-local-autosave.ts';
import {
  DEFAULT_CREATION_FORMAT,
  customCreationFormat,
  findCreationFormat,
  parsePositiveDimension,
  toEditorFormat,
} from '@/lib/editor/creation-formats.ts';
import { validateCanvasDocument } from '@/lib/editor/validation.ts';
import type { EditorDocument, EditorFormat, EditorMode } from '@/types/editor';

type EditorConfig = {
  mode: EditorMode;
  format: EditorFormat;
  document: EditorDocument | null;
  projectId: string | null;
  title?: string;
  notice: string | null;
  tab: EditorTab | null;
};

const RAIL_TABS = new Set<EditorTab>([
  'templates',
  'elements',
  'text',
  'uploads',
  'background',
  'tools',
  'projects',
]);

function blankConfig(notice: string | null = null, tab: EditorTab | null = null): EditorConfig {
  return {
    mode: DEFAULT_CREATION_FORMAT.mode,
    format: toEditorFormat(DEFAULT_CREATION_FORMAT),
    document: null,
    projectId: null,
    notice,
    tab,
  };
}

function readTab(raw: string | null): EditorTab | null {
  if (raw && RAIL_TABS.has(raw as EditorTab)) return raw as EditorTab;
  return null;
}

function defaultFormatFor(mode: EditorMode): EditorFormat {
  const id = mode === 'sticker' ? 'sticker-whatsapp' : 'meme-carre';
  return toEditorFormat(findCreationFormat(id) ?? DEFAULT_CREATION_FORMAT);
}

function formatForDocument(document: EditorDocument): EditorFormat {
  const custom = customCreationFormat(document.width, document.height);
  if (custom) return toEditorFormat(custom);
  return defaultFormatFor(document.mode);
}

async function loadTemplate(slug: string): Promise<EditorConfig> {
  try {
    const response = await fetch(`/api/templates/${encodeURIComponent(slug)}`);
    if (!response.ok) return blankConfig(messages['error.templateLoad']);
    const data = (await response.json()) as { template: TemplateItem };
    const template = data.template;
    const validated = validateCanvasDocument(template.projectData);
    return {
      mode: template.type,
      format: defaultFormatFor(template.type),
      document: validated.ok ? validated.value : null,
      projectId: null,
      title: template.title,
      notice: validated.ok ? null : messages['error.templateLoad'],
      tab: null,
    };
  } catch {
    return blankConfig(messages['error.templateLoad']);
  }
}

async function loadProject(id: string): Promise<EditorConfig> {
  try {
    const response = await fetch(`/api/projects/${encodeURIComponent(id)}`);
    if (!response.ok) return blankConfig(messages['error.projectNotFound']);
    const data = (await response.json()) as {
      project: { title: string; canvasData: unknown };
    };
    const validated = validateCanvasDocument(data.project.canvasData);
    if (!validated.ok || validated.value.mode !== 'meme' && validated.value.mode !== 'sticker') {
      return blankConfig(messages['error.projectLoad']);
    }
    return {
      mode: validated.value.mode,
      format: defaultFormatFor(validated.value.mode),
      document: validated.value,
      projectId: id,
      title: data.project.title,
      notice: null,
      tab: null,
    };
  } catch {
    return blankConfig(messages['error.projectLoad']);
  }
}

/** Point d'entrée client de `/editeur` : les paramètres restent hors du prerender. */
export function EditorEntry() {
  const params = useSearchParams();
  // Les paramètres ne sont lus qu'une fois : la sauvegarde met à jour l'URL
  // (`?project=…`) sans remonter l'éditeur et sans perdre le travail en cours.
  const [initialSearch] = useState(() => params.toString());
  const [generation, setGeneration] = useState(0);
  const tab = readTab(new URLSearchParams(initialSearch).get('tab'));
  const [config, setConfig] = useState<EditorConfig | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [lastProject, setLastProject] = useState<ProjectSummary | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Défère toute mutation d'état hors de la phase synchrone de l'effet.
      await Promise.resolve();
      const search = initialSearch;
      const query = new URLSearchParams(search);
      const tab = readTab(query.get('tab'));
      const projectId = query.get('p') ?? query.get('project');
      const modelSlug = query.get('modele');
      const formatId = query.get('format');

      if (projectId === LOCAL_DRAFT_PROJECT_ID) {
        const draft = readDraft();
        const validated = draft ? validateCanvasDocument(draft.document) : null;
        if (validated?.ok && (validated.value.mode === 'meme' || validated.value.mode === 'sticker')) {
          if (!cancelled) {
            setConfig({
              mode: validated.value.mode,
              format: formatForDocument(validated.value),
              document: validated.value,
              projectId: null,
              title: draft?.title,
              notice: null,
              tab,
            });
          }
        } else if (!cancelled) {
          setConfig(blankConfig(null, tab));
        }
        return;
      }
      if (projectId) {
        const loaded = await loadProject(projectId);
        if (!cancelled) setConfig({ ...loaded, tab });
        return;
      }
      if (modelSlug) {
        const loaded = await loadTemplate(modelSlug);
        if (!cancelled) setConfig({ ...loaded, tab });
        return;
      }
      if (formatId) {
        const preset = findCreationFormat(formatId);
        if (!preset) {
          if (!cancelled) setConfig(blankConfig(messages['format.invalid'], tab));
          return;
        }
        if (preset.id === 'custom') {
          const parsedWidth = parsePositiveDimension(query.get('w'));
          const parsedHeight = parsePositiveDimension(query.get('h'));
          if (parsedWidth && parsedHeight) {
            const custom = customCreationFormat(parsedWidth, parsedHeight);
            if (custom && !cancelled) {
              setConfig({
                ...blankConfig(null, tab),
                mode: custom.mode,
                format: toEditorFormat(custom),
              });
              return;
            }
          }
          if (!cancelled) {
            setConfig(blankConfig(null, tab));
            setCustomOpen(true);
          }
          return;
        }
        if (!cancelled) {
          setConfig({ ...blankConfig(null, tab), mode: preset.mode, format: toEditorFormat(preset) });
        }
        return;
      }

      // Reprend le brouillon local avant de proposer un projet du compte.
      const draft = readDraft();
      if (draft) {
        const validated = validateCanvasDocument(draft.document);
        if (validated.ok && (validated.value.mode === 'meme' || validated.value.mode === 'sticker')) {
          if (!cancelled) {
            setConfig({
              mode: validated.value.mode,
              format: formatForDocument(validated.value),
              document: validated.value,
              projectId: null,
              title: draft.title,
              notice: null,
              tab,
            });
          }
          return;
        }
      }

      try {
        const response = await fetch('/api/projects');
        const data = (await response.json().catch(() => null)) as
          | { projects?: ProjectSummary[] }
          | null;
        const projects = response.ok ? (data?.projects ?? []) : [];
        if (!cancelled && projects.length > 0) {
          setLastProject(projects[0]);
          setResumeOpen(true);
          setConfig(blankConfig(null, tab));
          return;
        }
      } catch {
        // Sans session ou réseau, un nouveau design vierge reste disponible.
      }
      if (!cancelled) setConfig(blankConfig(null, tab));
    })();
    return () => {
      cancelled = true;
    };
  }, [initialSearch]);

  const parsedWidth = parsePositiveDimension(width);
  const parsedHeight = parsePositiveDimension(height);
  const customValid = parsedWidth !== null && parsedHeight !== null;

  async function openResumedProject() {
    if (!lastProject) return;
    const loaded = await loadProject(lastProject.id);
    setConfig({ ...loaded, tab });
    setGeneration((value) => value + 1);
    window.history.replaceState(null, '', `/editeur?p=${encodeURIComponent(lastProject.id)}`);
  }

  function startNewDesign() {
    setConfig(blankConfig(null, tab));
    setGeneration((value) => value + 1);
    window.history.replaceState(null, '', '/editeur?format=meme-carre');
  }

  function applyCustomSize() {
    if (parsedWidth === null || parsedHeight === null) return;
    const custom = customCreationFormat(parsedWidth, parsedHeight);
    if (!custom) return;
    setCustomOpen(false);
    setConfig({ ...blankConfig(null, tab), mode: custom.mode, format: toEditorFormat(custom) });
    setGeneration((value) => value + 1);
    window.history.replaceState(
      null,
      '',
      `/editeur?format=custom&w=${parsedWidth}&h=${parsedHeight}`
    );
  }

  if (!config) {
    return (
      <div className="flex flex-1 items-center justify-center p-8 text-base text-muted">
        {messages['editor.loading']}
      </div>
    );
  }

  return (
    <>
      <EditorLayout
        key={generation}
        mode={config.mode}
        initialFormat={config.format}
        initialDocument={config.document}
        initialProjectId={config.projectId}
        initialTitle={config.title}
        initialTab={config.tab}
        initialNotice={config.notice}
      />

      <Dialog
        open={resumeOpen}
        onOpenChange={setResumeOpen}
        title={messages['resume.title']}
        footer={
          <div className="flex flex-wrap gap-2">
            {lastProject ? (
              <Button
                fullWidth
                onClick={() => {
                  setResumeOpen(false);
                  void openResumedProject();
                }}
              >
                {messages['resume.continue']}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setResumeOpen(false);
                startNewDesign();
              }}
            >
              {messages['resume.new']}
            </Button>
          </div>
        }
      >
        <p className="text-base text-muted">
          {lastProject ? lastProject.title : messages['resume.title']}
        </p>
      </Dialog>

      <Dialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        title={messages['editor.custom.title']}
        description={messages['editor.custom.description']}
        footer={
          <Button
            fullWidth
            disabled={!customValid}
            onClick={() => {
              if (!customValid) return;
              applyCustomSize();
            }}
          >
            {messages['nav.createDesign']}
          </Button>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={messages['common.width']}
            name="entry-width"
            type="number"
            min={50}
            max={4096}
            value={width}
            onChange={(event) => setWidth(event.target.value)}
          />
          <Field
            label={messages['common.height']}
            name="entry-height"
            type="number"
            min={50}
            max={4096}
            value={height}
            onChange={(event) => setHeight(event.target.value)}
          />
        </div>
        {!customValid && (width || height) ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {messages['editor.custom.invalid']}
          </p>
        ) : null}
      </Dialog>
    </>
  );
}
