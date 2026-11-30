'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  History as HistoryIcon,
  ImagePlus,
  Layers3,
  LayoutTemplate,
  PaintBucket,
  Settings2,
  Shapes,
  SlidersHorizontal,
  Type,
  Upload,
  WandSparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import { EditorCanvas } from './EditorCanvas';
import { ExportDialog } from './ExportDialog';
import { FormatMenu } from './FormatMenu';
import { History } from './History';
import { PublishDialog } from './PublishDialog';
import { Layers } from './Layers';
import { Properties } from './Properties';
import { Toolbar } from './Toolbar';
import { BackgroundPanel } from './panels/BackgroundPanel';
import { ElementsPanel } from './panels/ElementsPanel';
import { ProjectsPanel } from './panels/ProjectsPanel';
import { TemplatesPanel } from './panels/TemplatesPanel';
import { TextPanel } from './panels/TextPanel';
import { ToolsPanel } from './panels/ToolsPanel';
import { UploadPanel } from './panels/UploadPanel';
import { BottomBar } from './shell/BottomBar';
import { ContextBar } from './shell/ContextBar';
import { DownloadMenu } from './shell/DownloadMenu';
import { ResizeMenu } from './shell/ResizeMenu';
import { SelectionOverlay } from './shell/SelectionOverlay';
import { TopBar } from './shell/TopBar';
import { SaveDialog } from '@/components/projects/SaveDialog';
import { Dialog } from '@/components/ui/Dialog';
import { messages } from '@/config/messages.fr.ts';
import { useEditorUi, type EditorTab } from '@/features/editor/ui-store.ts';
import { useEditor } from '@/hooks/use-editor';
import { downloadDataUrl } from '@/lib/download/data-url.ts';
import { cn } from '@/lib/utils/cn';
import type { EditorMode } from '@/types/editor';

type InspectorTab = 'properties' | 'layers' | 'history';
type MobilePanel = 'create' | InspectorTab | null;
type RailTab = 'templates' | 'elements' | 'text' | 'uploads' | 'background' | 'tools' | 'projects';

type RailItem = {
  id: RailTab;
  label: string;
  legacyLabel?: string;
  target: string;
  icon: LucideIcon;
};

type InspectorItem = {
  id: InspectorTab;
  label: string;
  target: string;
  icon: LucideIcon;
};

const RAIL_ITEMS: RailItem[] = [
  {
    id: 'templates',
    label: messages['nav.templates'],
    legacyLabel: 'Bibliothèque',
    target: 'panel-templates',
    icon: LayoutTemplate,
  },
  { id: 'elements', label: messages['nav.elements'], target: 'panel-elements', icon: Shapes },
  {
    id: 'text',
    label: messages['nav.text'],
    legacyLabel: 'Texte et emojis',
    target: 'panel-text',
    icon: Type,
  },
  { id: 'uploads', label: messages['nav.uploads'], target: 'panel-uploads', icon: Upload },
  {
    id: 'background',
    label: messages['nav.background'],
    target: 'panel-background',
    icon: PaintBucket,
  },
  { id: 'tools', label: messages['nav.tools'], target: 'panel-tools', icon: WandSparkles },
  {
    id: 'projects',
    label: messages['nav.projects'],
    target: 'panel-projects',
    icon: FolderOpen,
  },
];

const INSPECTOR_ITEMS: InspectorItem[] = [
  { id: 'properties', label: 'Propriétés', target: 'section-properties', icon: SlidersHorizontal },
  { id: 'layers', label: messages['nav.layers'], target: 'section-layers', icon: Layers3 },
  { id: 'history', label: messages['nav.history'], target: 'section-history', icon: HistoryIcon },
];

const MOBILE_TABS = [
  { id: 'create', label: 'Créer', icon: ImagePlus },
  { id: 'properties', label: 'Modifier', icon: SlidersHorizontal },
  { id: 'layers', label: messages['nav.layers'], icon: Layers3 },
  { id: 'history', label: messages['nav.history'], icon: HistoryIcon },
] as const;

const LEFT_PANEL =
  'fixed inset-x-0 bottom-[var(--bottombar-h)] z-[var(--z-sheet)] max-h-[78vh] overflow-y-auto rounded-t-xl border-t border-line bg-surface p-4 text-ink shadow-e3 overscroll-contain lg:static lg:z-auto lg:h-full lg:max-h-none lg:w-[var(--panel-w)] lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-r lg:border-t-0 lg:p-4';
const RIGHT_PANEL =
  'fixed inset-x-0 bottom-[var(--bottombar-h)] z-[var(--z-sheet)] max-h-[78vh] overflow-y-auto rounded-t-xl border-t border-line bg-surface p-4 text-ink shadow-e3 overscroll-contain lg:static lg:z-auto lg:h-full lg:max-h-none lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-l lg:border-t-0 lg:p-4';
const SECTION = 'scroll-mt-4 border-b border-line pb-4 last:border-b-0 last:pb-0';

type EditorLayoutProps = {
  mode: EditorMode;
  title: string;
  account: ReactNode;
};

/**
 * Coque studio : barre supérieure, rail à sept onglets, panneau repliable,
 * espace de travail et barre du bas. Toutes les commandes viennent de
 * `useEditor` : aucun panneau n'importe Fabric.js directement.
 */
export function EditorLayout({ mode, title, account }: EditorLayoutProps) {
  const editor = useEditor({ mode });
  const { fitToViewport } = editor;
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTarget, setLibraryTarget] = useState('panel-templates');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties');
  const [projectTitle, setProjectTitle] = useState('');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const panelCollapsed = useEditorUi((state) => state.panelCollapsed);
  const toggleCollapsed = useEditorUi((state) => state.togglePanel);
  const activeTab = useEditorUi((state) => state.activeTab);
  const openTab = useEditorUi((state) => state.openTab);
  const leftTab: EditorTab = activeTab ?? 'templates';

  const leftOpen = (mobilePanel === 'create' || libraryOpen) && !panelCollapsed;
  const rightOpen =
    mobilePanel === 'properties' || mobilePanel === 'layers' || mobilePanel === 'history' || inspectorOpen;
  const activeInspectorTab: InspectorTab =
    mobilePanel === 'properties' || mobilePanel === 'layers' || mobilePanel === 'history'
      ? mobilePanel
      : inspectorTab;
  const canvasDisplayWidth =
    editor.snapshot.width * editor.snapshot.zoom * editor.snapshot.displayScale;
  const canvasDisplayHeight =
    editor.snapshot.height * editor.snapshot.zoom * editor.snapshot.displayScale;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const applyFit = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const compact = rect.width < 640;
      const horizontalInset = compact ? 64 : 24;
      const verticalInset = compact ? 32 : 24;
      const maxWidth = compact ? 288 : Number.POSITIVE_INFINITY;

      fitToViewport({
        width: Math.max(0, Math.min(rect.width - horizontalInset, maxWidth)),
        height: Math.max(0, rect.height - verticalInset),
      });
    };

    applyFit();
    const observer = new ResizeObserver(applyFit);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [fitToViewport, editor.snapshot.ready, editor.snapshot.width, editor.snapshot.height]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (shortcutsOpen || document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;

      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      const inCanvas =
        target === document.body ||
        target?.tagName === 'CANVAS' ||
        Boolean(target?.closest('[data-testid="canvas-stage"]'));

      if (event.key === 'Escape' && inCanvas) {
        editor.clearSelection();
        return;
      }
      if (modifier && key === 'a') {
        event.preventDefault();
        editor.selectAll();
        return;
      }
      if (modifier && key === '0') {
        event.preventDefault();
        editor.fitToViewport();
        return;
      }
      if (modifier && key === '1') {
        event.preventDefault();
        editor.setZoom(1);
        return;
      }
      if (inCanvas && event.key === 'Tab') {
        event.preventDefault();
        editor.selectNext(event.shiftKey ? 'previous' : 'next');
        return;
      }
      if (inCanvas && event.key.startsWith('Arrow')) {
        const step = event.shiftKey ? 10 : 1;
        const deltas: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        };
        const delta = deltas[event.key];
        if (delta) {
          event.preventDefault();
          editor.nudgeSelected(delta[0], delta[1]);
        }
        return;
      }
      if (inCanvas && event.key === 'Enter' && !target?.closest('button')) {
        event.preventDefault();
        editor.editSelectedText();
        return;
      }
      if (modifier && !inCanvas) return;
      if (modifier && key === 'b' && inCanvas) {
        event.preventDefault();
        editor.updateSelected({
          fontWeight: editor.snapshot.selectedFontWeight === 'bold' ? 'normal' : 'bold',
        });
      } else if (modifier && key === 'i' && inCanvas) {
        event.preventDefault();
        editor.updateSelected({
          fontStyle: editor.snapshot.selectedFontStyle === 'italic' ? 'normal' : 'italic',
        });
      } else if (modifier && key === 'u' && inCanvas) {
        event.preventDefault();
        editor.updateSelected({ underline: !editor.snapshot.selectedUnderline });
      } else if (modifier && event.shiftKey && key === 'x' && inCanvas) {
        event.preventDefault();
        editor.updateSelected({ linethrough: !editor.snapshot.selectedLinethrough });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editor, shortcutsOpen]);

  function jumpTo(target: string) {
    requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function toggleLibrary(target: string, tab: RailTab = 'templates') {
    if (leftOpen && libraryTarget === target) {
      setLibraryOpen(false);
      setMobilePanel(null);
      openTab(null);
      return;
    }
    setLibraryTarget(target);
    setLibraryOpen(true);
    setMobilePanel('create');
    openTab(tab);
    jumpTo(target);
  }

  function toggleInspector(tab: InspectorTab, target = `section-${tab}`) {
    if (rightOpen && inspectorTab === tab) {
      setInspectorOpen(false);
      setMobilePanel(null);
      return;
    }
    setInspectorTab(tab);
    setInspectorOpen(true);
    setMobilePanel(tab);
    jumpTo(target);
  }

  function togglePanel(panel: Exclude<MobilePanel, null>) {
    const next: MobilePanel = mobilePanel === panel ? null : panel;
    setMobilePanel(next);
    setLibraryOpen(next === 'create');
    setInspectorOpen(next !== null && next !== 'create');
    if (next === 'create') {
      openTab(leftTab);
      setLibraryTarget(`panel-${leftTab}`);
    } else if (next) {
      setInspectorTab(next);
    }
  }

  function newDesign() {
    editor.clearCanvas();
    setProjectTitle('');
    setActiveProjectId(null);
  }

  function downloadImage() {
    const dataUrl = editor.exportImage({
      format: 'png',
      multiplier: 1,
      transparent: editor.snapshot.transparent || mode === 'sticker',
    });
    if (!dataUrl) return;
    downloadDataUrl(dataUrl, `meme-studio-${Date.now()}.png`);
    setNotice(messages['export.downloaded']);
  }

  function renderLeftPanel() {
    switch (leftTab) {
      case 'templates':
        return (
          <TemplatesPanel
            editor={editor}
            mode={mode}
            onNotice={setNotice}
          />
        );
      case 'elements':
        return <ElementsPanel editor={editor} />;
      case 'text':
        return <TextPanel editor={editor} />;
      case 'uploads':
        return <UploadPanel editor={editor} onNotice={setNotice} />;
      case 'background':
        return <BackgroundPanel editor={editor} mode={mode} />;
      case 'tools':
        return <ToolsPanel editor={editor} onNotice={setNotice} />;
      case 'projects':
        return (
          <ProjectsPanel
            editor={editor}
            activeProjectId={activeProjectId}
            onTitleChange={setProjectTitle}
            onActiveProjectChange={setActiveProjectId}
            onNotice={setNotice}
            onNewDesign={newDesign}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div
      className="editor-shell flex min-h-0 flex-1 flex-col"
      data-panel-collapsed={panelCollapsed}
    >
      <TopBar
        editor={editor}
        pageTitle={title}
        title={projectTitle}
        onTitleChange={setProjectTitle}
        account={account}
        resize={<ResizeMenu editor={editor} mode={mode} onNotice={setNotice} />}
        downloadMenu={
          <DownloadMenu
            editor={editor}
            mode={mode}
            title={projectTitle}
            onNotice={setNotice}
          />
        }
        onNewDesign={newDesign}
        onOpenProjects={() => toggleLibrary('panel-projects', 'projects')}
        onOpenUploads={() => toggleLibrary('panel-uploads', 'uploads')}
        onDownload={downloadImage}
        onShortcuts={() => setShortcutsOpen(true)}
      />

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <nav
          aria-label="Outils de l’éditeur"
          className="hidden w-[var(--rail-w)] shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-line bg-surface py-2 lg:flex [scrollbar-width:none]"
        >
          <span className="mb-2 text-2xs font-bold uppercase tracking-widest text-muted">
            Studio
          </span>
          {RAIL_ITEMS.map(({ id, label, legacyLabel, target, icon: Icon }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={legacyLabel ?? label}
              aria-pressed={libraryOpen && libraryTarget === target}
              onClick={() => toggleLibrary(target, id)}
              className={cn(
                'flex min-h-16 w-[calc(var(--rail-w)-8px)] shrink-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-2xs font-semibold text-muted transition hover:bg-surface-hover hover:text-ink',
                libraryOpen && libraryTarget === target && 'bg-primary-tint text-primary'
              )}
            >
              <Icon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <aside
          aria-label="Panneau de création"
          className={cn(LEFT_PANEL, !leftOpen && 'hidden')}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-2xs font-semibold uppercase tracking-widest text-primary">
                {RAIL_ITEMS.find((item) => item.id === leftTab)?.label ?? messages['nav.templates']}
              </p>
              <h2 className="text-base font-semibold">{messages['create.title']}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobilePanel(null);
                setLibraryOpen(false);
                openTab(null);
              }}
              aria-label={messages['common.close']}
              className="rounded-md p-2 hover:bg-surface-hover lg:hidden"
            >
              <X aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          <div id={libraryTarget} className={cn(SECTION, 'min-w-0')}>
            {renderLeftPanel()}
          </div>

          <button
            type="button"
            aria-label={panelCollapsed ? messages['top.expandPanel'] : messages['top.collapsePanel']}
            title={panelCollapsed ? messages['top.expandPanel'] : messages['top.collapsePanel']}
            onClick={toggleCollapsed}
            className="absolute -right-4 top-1/2 hidden h-18 w-4 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-line bg-surface text-muted hover:bg-surface-hover lg:flex"
          >
            {panelCollapsed ? (
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
            )}
          </button>
        </aside>

        {panelCollapsed ? (
          <button
            type="button"
            aria-label={messages['top.expandPanel']}
            title={messages['top.expandPanel']}
            onClick={toggleCollapsed}
            className="absolute left-[var(--rail-w)] top-1/2 z-[var(--z-panel)] hidden h-18 w-4 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-line bg-surface text-muted hover:bg-surface-hover lg:flex"
          >
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        ) : null}

        <section
          aria-label="Espace de travail"
          className="flex min-h-0 min-w-0 flex-1 flex-col bg-workspace pb-[var(--bottombar-h)] lg:h-full lg:pb-0"
        >
          <div className="shrink-0 border-b border-line bg-surface px-2 py-2 sm:px-3">
            <Toolbar editor={editor} mode={mode} />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-2 py-2 sm:px-3 [&_button]:min-h-10 [&_button]:px-3 [&_button]:text-xs">
            <p className="hidden text-xs text-muted xl:block">
              {messages['save.ready']}
            </p>
            <div className="flex w-full items-center gap-2 overflow-x-auto lg:w-auto lg:overflow-visible">
              <Settings2 aria-hidden="true" className="hidden h-4 w-4 text-muted xl:block" />
              <FormatMenu editor={editor} mode={mode} />
              <SaveDialog editor={editor} mode={mode} />
              <ExportDialog editor={editor} mode={mode} />
              <PublishDialog editor={editor} mode={mode} />
            </div>
          </div>

          <ContextBar
            editor={editor}
            resize={<ResizeMenu editor={editor} mode={mode} onNotice={setNotice} />}
          />

          {editor.snapshot.error ? (
            <div className="px-3 pt-3">
              <p
                role="alert"
                className="rounded-md border border-danger/40 bg-surface px-4 py-3 text-sm text-danger shadow-e1"
              >
                {editor.snapshot.error}
              </p>
            </div>
          ) : null}

          {notice ? (
            <p role="status" className="px-3 pt-2 text-xs text-muted">
              {notice}
            </p>
          ) : null}

          <div
            data-testid="canvas-stage"
            className="min-h-0 flex-1 overflow-auto bg-workspace p-3 sm:p-6"
          >
            <div className="flex h-full min-h-full w-full flex-col">
              <EditorCanvas
                canvasRef={editor.canvasElementRef}
                viewportRef={viewportRef}
                width={editor.snapshot.width}
                height={editor.snapshot.height}
                ready={editor.snapshot.ready}
                displayScale={editor.snapshot.displayScale}
                zoom={editor.snapshot.zoom}
                transparent={editor.snapshot.transparent || mode === 'sticker'}
                guides={editor.snapshot.guides}
                overlay={
                  <SelectionOverlay
                    editor={editor}
                    containerWidth={canvasDisplayWidth}
                    containerHeight={canvasDisplayHeight}
                  />
                }
              />
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 lg:static">
            <BottomBar
              editor={editor}
              onShortcuts={() => setShortcutsOpen(true)}
              onTogglePanel={() => toggleLibrary('panel-templates', 'templates')}
            />
          </div>
        </section>

        <nav
          aria-label="Réglages de l’éditeur"
          className="hidden w-12 shrink-0 flex-col items-center gap-1 border-l border-line bg-surface py-3 lg:flex"
        >
          <span className="mb-1 text-2xs font-bold uppercase tracking-widest text-muted">
            Édition
          </span>
          {INSPECTOR_ITEMS.map(({ id, label, target, icon: Icon }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={inspectorOpen && inspectorTab === id}
              onClick={() => toggleInspector(id, target)}
              className={cn(
                'grid size-10 place-items-center rounded-md text-muted transition hover:bg-surface-hover hover:text-ink',
                inspectorOpen && inspectorTab === id && 'bg-primary-tint text-primary'
              )}
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
            </button>
          ))}
        </nav>

        <aside
          aria-label="Inspecteur"
          className={cn(RIGHT_PANEL, !rightOpen && 'hidden')}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-2xs font-semibold uppercase tracking-widest text-primary">
                {messages['common.edit']}
              </p>
              <h2 className="text-base font-semibold">
                {activeInspectorTab === 'layers'
                  ? messages['nav.layers']
                  : activeInspectorTab === 'history'
                    ? messages['nav.history']
                    : messages['common.edit']}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobilePanel(null);
                setInspectorOpen(false);
              }}
              aria-label={messages['common.close']}
              className="rounded-md p-2 hover:bg-surface-hover lg:hidden"
            >
              <X aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="space-y-4">
            <div
              id="section-properties"
              className={cn(SECTION, activeInspectorTab !== 'properties' && 'hidden')}
            >
              <Properties editor={editor} />
            </div>
            <div
              id="section-layers"
              className={cn(SECTION, activeInspectorTab !== 'layers' && 'hidden')}
            >
              <Layers editor={editor} />
            </div>
            <div
              id="section-history"
              className={cn(SECTION, activeInspectorTab !== 'history' && 'hidden')}
            >
              <History editor={editor} />
            </div>
          </div>
        </aside>

        {mobilePanel ? (
          <button
            type="button"
            aria-label={messages['common.close']}
            onClick={() => setMobilePanel(null)}
            className="fixed inset-0 z-[var(--z-panel)] bg-overlay lg:hidden"
          />
        ) : null}

        <nav
          aria-label="Panneaux de l’éditeur"
          className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] text-ink lg:hidden"
        >
          {MOBILE_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mobilePanel === id}
              onClick={() => togglePanel(id)}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-2xs font-semibold transition',
                mobilePanel === id ? 'text-primary' : 'text-muted hover:text-ink'
              )}
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </nav>
      </div>

      <Dialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
        title={messages['shortcuts.title']}
      >
        <ul className="space-y-2 text-sm">
          <li>{messages['shortcuts.undo']} — Ctrl+Z / Ctrl+⇧+Z</li>
          <li>{messages['shortcuts.zoom']} — Ctrl + molette</li>
          <li>{messages['shortcuts.fit']} — Ctrl+0</li>
          <li>{messages['shortcuts.delete']} — Suppr</li>
          <li>{messages['shortcuts.pan']}</li>
          <li>{messages['shortcuts.selectAll']}</li>
          <li>{messages['shortcuts.next']}</li>
          <li>{messages['shortcuts.nudge']}</li>
          <li>{messages['shortcuts.editText']}</li>
          <li>{messages['shortcuts.textStyle']}</li>
          <li>{messages['shortcuts.deselect']}</li>
        </ul>
      </Dialog>
    </div>
  );
}
