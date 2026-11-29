'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  History as HistoryIcon,
  ImagePlus,
  Layers3,
  Settings2,
  Shapes,
  SlidersHorizontal,
  Type,
  X,
  type LucideIcon,
} from 'lucide-react';
import { EditorCanvas } from './EditorCanvas';
import { ExportDialog } from './ExportDialog';
import { FormatMenu } from './FormatMenu';
import { History } from './History';
import { ImageControls } from './ImageControls';
import { PublishDialog } from './PublishDialog';
import { Layers } from './Layers';
import { Properties } from './Properties';
import { ShapeControls } from './ShapeControls';
import { Sidebar } from './Sidebar';
import { TextControls } from './TextControls';
import { Toolbar } from './Toolbar';
import { SaveDialog } from '@/components/projects/SaveDialog';
import { useEditor } from '@/hooks/use-editor';
import { cn } from '@/lib/utils/cn';
import type { EditorMode } from '@/types/editor';

type InspectorTab = 'properties' | 'layers' | 'history';
type MobilePanel = 'create' | InspectorTab | null;

type RailItem = {
  id: string;
  label: string;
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
  { id: 'library', label: 'Bibliothèque', target: 'section-format', icon: BookOpen },
  { id: 'document', label: 'Document', target: 'section-format', icon: Settings2 },
  { id: 'text', label: 'Texte et emojis', target: 'section-text', icon: Type },
  { id: 'shape', label: 'Formes', target: 'section-shape', icon: Shapes },
  { id: 'image', label: 'Images', target: 'section-image', icon: ImagePlus },
];

const INSPECTOR_ITEMS: InspectorItem[] = [
  { id: 'properties', label: 'Propriétés', target: 'section-properties', icon: SlidersHorizontal },
  { id: 'layers', label: 'Calques', target: 'section-layers', icon: Layers3 },
  { id: 'history', label: 'Historique', target: 'section-history', icon: HistoryIcon },
];

const MOBILE_TABS = [
  { id: 'create', label: 'Créer', icon: ImagePlus },
  { id: 'properties', label: 'Modifier', icon: SlidersHorizontal },
  { id: 'layers', label: 'Calques', icon: Layers3 },
  { id: 'history', label: 'Historique', icon: HistoryIcon },
] as const;

const LEFT_PANEL = 'fixed inset-x-0 bottom-14 z-40 max-h-[78vh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-slate-900/95 p-4 shadow-2xl shadow-black/70 overscroll-contain lg:static lg:z-auto lg:h-full lg:max-h-none lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-x lg:border-t-0 lg:bg-slate-900/60 lg:p-3';
const RIGHT_PANEL = 'fixed inset-x-0 bottom-14 z-40 max-h-[78vh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-slate-900/95 p-4 shadow-2xl shadow-black/70 overscroll-contain lg:static lg:z-auto lg:h-full lg:max-h-none lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-x lg:border-t-0 lg:bg-slate-900/60 lg:p-3';
const SECTION = 'scroll-mt-4 border-b border-white/5 pb-4 last:border-b-0 last:pb-0';

/**
 * Composition de l'éditeur en coque studio : rail, panneaux repliables, scène
 * ajustée à la fenêtre et inspecteur à onglets. Toutes les commandes viennent
 * de `useEditor` : aucun panneau n'importe Fabric.js directement.
 */
export function EditorLayout({ mode }: { mode: EditorMode }) {
  const editor = useEditor({ mode });
  const { fitToViewport, snapshot: editorSnapshot } = editor;
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTarget, setLibraryTarget] = useState('section-format');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties');
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const leftOpen = mobilePanel === 'create' || libraryOpen;
  const rightOpen =
    mobilePanel === 'properties' || mobilePanel === 'layers' || mobilePanel === 'history' || inspectorOpen;
  const activeInspectorTab: InspectorTab =
    mobilePanel === 'properties' || mobilePanel === 'layers' || mobilePanel === 'history'
      ? mobilePanel
      : inspectorTab;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const applyFit = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Sur téléphone, Canva garde une page largement dégagée autour du dessin
      // et laisse la place aux outils du bas : on réduit donc la zone cible.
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
  }, [fitToViewport, editorSnapshot.ready, editorSnapshot.width, editorSnapshot.height]);

  function jumpTo(target: string) {
    requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function toggleLibrary(target: string) {
    if (leftOpen && libraryTarget === target) {
      setLibraryOpen(false);
      setMobilePanel(null);
      return;
    }
    setLibraryTarget(target);
    setLibraryOpen(true);
    setMobilePanel('create');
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
    if (next && next !== 'create') setInspectorTab(next);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-full">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-900/60 px-2 py-2 sm:px-3 [&_button]:min-h-10 [&_button]:px-3 [&_button]:text-xs">
        <p className="hidden text-xs text-slate-400 sm:block">
          Projet local · enregistrez pour le retrouver dans votre espace privé
        </p>
        <div className="flex w-full items-center gap-2 overflow-x-auto lg:w-auto lg:overflow-visible">
          <FormatMenu editor={editor} mode={mode} />
          <SaveDialog editor={editor} mode={mode} />
          <ExportDialog editor={editor} mode={mode} />
          <PublishDialog editor={editor} mode={mode} />
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <nav
          aria-label="Outils de l’éditeur"
          className="hidden w-14 shrink-0 flex-col items-center gap-1 border-r border-white/10 bg-slate-900/70 py-3 lg:flex"
        >
          <span className="mb-1 text-[9px] font-bold uppercase tracking-widest text-slate-500">
            Outils
          </span>
          {RAIL_ITEMS.map(({ id, label, target, icon: Icon }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={libraryOpen && libraryTarget === target}
              onClick={() => toggleLibrary(target)}
              className={cn(
                'grid size-10 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400',
                libraryOpen && libraryTarget === target && 'bg-violet-500/20 text-violet-200'
              )}
            >
              <Icon className="size-5" />
            </button>
          ))}
        </nav>

        <aside
          aria-label="Panneau de création"
          className={cn(LEFT_PANEL, !leftOpen && 'hidden')}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                Bibliothèque
              </p>
              <h2 className="text-sm font-semibold text-white">Créer</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobilePanel(null);
                setLibraryOpen(false);
              }}
              aria-label="Fermer le panneau de création"
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div id="section-format" className={SECTION}>
              <Sidebar editor={editor} mode={mode} />
            </div>
            <div id="section-text" className={SECTION}>
              <TextControls editor={editor} />
            </div>
            <div id="section-shape" className={SECTION}>
              <ShapeControls editor={editor} />
            </div>
            <div id="section-image" className={SECTION}>
              <ImageControls editor={editor} />
            </div>
          </div>
        </aside>

        <section
          aria-label="Espace de travail"
          className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-950 pb-16 lg:h-full lg:pb-0"
        >
          <div className="border-b border-white/10 bg-slate-900/40 px-2 py-2 sm:px-3">
            <Toolbar editor={editor} mode={mode} />
          </div>

          {editor.snapshot.error ? (
            <div className="px-3 pt-3">
              <p
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                {editor.snapshot.error}
              </p>
            </div>
          ) : null}

          <div
            data-testid="canvas-stage"
            className="min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.08),transparent_70%)] p-3 sm:p-6"
          >
            <div className="flex h-full min-h-full w-full flex-col">
              <EditorCanvas
                canvasRef={editor.canvasElementRef}
                viewportRef={viewportRef}
                width={editor.snapshot.width}
                height={editor.snapshot.height}
                ready={editor.snapshot.ready}
                displayScale={editor.snapshot.displayScale}
                transparent={editor.snapshot.transparent || mode === 'sticker'}
              />
            </div>
          </div>
        </section>

        <nav
          aria-label="Réglages de l’éditeur"
          className="hidden w-12 shrink-0 flex-col items-center gap-1 border-l border-white/10 bg-slate-900/70 py-3 lg:flex"
        >
          <span className="mb-1 text-[9px] font-bold uppercase tracking-widest text-slate-500">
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
                'grid size-10 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400',
                inspectorOpen && inspectorTab === id && 'bg-violet-500/20 text-violet-200'
              )}
            >
              <Icon className="size-5" />
            </button>
          ))}
        </nav>

        <aside
          aria-label="Inspecteur"
          className={cn(RIGHT_PANEL, !rightOpen && 'hidden')}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                Réglages
              </p>
              <h2 className="text-sm font-semibold text-white">
                {activeInspectorTab === 'layers'
                  ? 'Calques'
                  : activeInspectorTab === 'history'
                    ? 'Historique'
                    : 'Inspecteur'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobilePanel(null);
                setInspectorOpen(false);
              }}
              aria-label="Fermer l’inspecteur"
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <X className="size-5" />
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
            aria-label="Fermer le panneau"
            onClick={() => setMobilePanel(null)}
            className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden"
          />
        ) : null}

        <nav
          aria-label="Panneaux de l’éditeur"
          className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-white/10 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          {MOBILE_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mobilePanel === id}
              onClick={() => togglePanel(id)}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition',
                mobilePanel === id ? 'text-violet-300' : 'text-slate-400 hover:text-white'
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
