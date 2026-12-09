'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  LayoutTemplate,
  PaintBucket,
  Shapes,
  Type,
  Upload,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react';
import { EditorCanvas } from './EditorCanvas';
import { ExportDialog } from './ExportDialog';
import { Properties } from './Properties';
import { PublishDialog } from './PublishDialog';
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
import { MobileToolbar } from './shell/MobileToolbar';
import { ResizeMenu } from './shell/ResizeMenu';
import { SelectionOverlay } from './shell/SelectionOverlay';
import { TopBar } from './shell/TopBar';
import { SaveDialog } from '@/components/projects/SaveDialog';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { messages } from '@/config/messages.fr.ts';
import { useEditorUi, type EditorTab } from '@/features/editor/ui-store.ts';
import { useBreakpoint } from '@/hooks/use-breakpoint.ts';
import { useCanvasGestures } from '@/hooks/use-canvas-gestures.ts';
import { useEditor } from '@/hooks/use-editor';
import { useLocalAutosave } from '@/hooks/use-local-autosave.ts';
import { cn } from '@/lib/utils/cn';
import type { EditorDocument, EditorFormat, EditorMode } from '@/types/editor';

type RailTab = 'templates' | 'elements' | 'text' | 'uploads' | 'background' | 'tools' | 'projects';

type RailItem = {
  id: RailTab;
  label: string;
  legacyLabel?: string;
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
    legacyLabel: 'Projets',
    target: 'panel-projects',
    icon: FolderOpen,
  },
];

const ZOOM_PERCENT_STEPS = [10, 25, 50, 75, 100, 125, 150, 200, 300, 400, 800] as const;

const SETTING_SHEETS = new Set([
  'font',
  'font-size',
  'color',
  'align',
  'spacing',
  'effects',
  'position',
  'opacity',
  'stroke',
  'selection',
  'file',
]);

function selectionTypeFor(type: string | null, count: number): 'none' | 'text' | 'image' | 'shape' | 'group' | 'multi' {
  if (count === 0) return 'none';
  if (count > 1 || type === 'ActiveSelection') return 'multi';
  const value = (type ?? '').toLowerCase();
  if (value.includes('text')) return 'text';
  if (value.includes('image')) return 'image';
  if (value.includes('group')) return 'group';
  return 'shape';
}

function sheetTitle(kind: string | null): string {
  if (!kind) return messages['common.edit'];
  const rail = RAIL_ITEMS.find((item) => item.id === kind);
  if (rail) return rail.label;
  if (kind === 'file') return messages['top.file'];
  if (kind === 'selection') return messages['common.more'];
  if (kind === 'color' || kind === 'stroke') return messages['context.color'];
  if (kind === 'font') return messages['context.font'];
  if (kind === 'font-size') return messages['context.fontSize'];
  if (kind === 'align') return messages['context.align'];
  if (kind === 'spacing') return messages['context.spacing'];
  if (kind === 'effects') return messages['context.effects'];
  if (kind === 'position') return messages['context.position'];
  if (kind === 'opacity') return messages['context.opacity'];
  return messages['common.edit'];
}

type EditorLayoutProps = {
  mode: EditorMode;
  initialFormat?: EditorFormat | null;
  initialDocument?: EditorDocument | null;
  initialProjectId?: string | null;
  initialTitle?: string;
  initialTab?: EditorTab | null;
  initialNotice?: string | null;
};

/**
 * Coquille studio conforme à UI_SPEC.md §5 : barre supérieure, rail à sept
 * onglets, panneau latéral repliable, espace de travail (barre contextuelle,
 * page, barre du bas). Toutes les commandes viennent de `useEditor`.
 */
export function EditorLayout({
  mode,
  initialFormat = null,
  initialDocument = null,
  initialProjectId = null,
  initialTitle,
  initialTab = null,
  initialNotice = null,
}: EditorLayoutProps) {
  const editor = useEditor({ mode });
  const { fitToViewport } = editor;
  const router = useRouter();
  const breakpoint = useBreakpoint();
  // Dimensions par mode (UI_SPEC.md §3, §5, §16, §18) : le paysage compact
  // (hauteur ≤ 500 px) prime sur la largeur, la tablette étroite superpose
  // son panneau, le mobile utilise la barre d'outils du bas.
  const layout = (() => {
    const { width: w, height: h } = breakpoint;
    if (w > h && h <= 500) {
      return { mode: 'landscape' as const, header: 44, rail: 56, contextBar: 44, bottomBar: undefined, mobileToolbar: undefined, panel: undefined, margin: 16 };
    }
    if (w < 768) {
      return { mode: 'mobile' as const, header: 48, rail: undefined, contextBar: undefined, bottomBar: undefined, mobileToolbar: 64, panel: undefined, margin: w >= 480 ? 24 : 16 };
    }
    if (w < 900) {
      return { mode: 'tablet' as const, header: 52, rail: 64, contextBar: 48, bottomBar: 44, mobileToolbar: undefined, panel: undefined, margin: 24 };
    }
    if (w < 1024) {
      return { mode: 'tablet' as const, header: 52, rail: 64, contextBar: 48, bottomBar: 44, mobileToolbar: undefined, panel: 300, margin: 24 };
    }
    if (w < 1280) {
      return { mode: 'desktop' as const, header: 56, rail: 64, contextBar: 48, bottomBar: 44, mobileToolbar: undefined, panel: 320, margin: 32 };
    }
    return { mode: 'desktop' as const, header: 56, rail: 72, contextBar: 48, bottomBar: 44, mobileToolbar: undefined, panel: 360, margin: 32 };
  })();
  const isMobile = layout.mode === 'mobile';
  const showRail = layout.rail !== undefined;
  const showContext = layout.contextBar !== undefined;
  const showBottom = layout.bottomBar !== undefined;
  const panelOverlay =
    layout.mode === 'landscape' || (layout.mode === 'tablet' && layout.panel === undefined);
  const panelWidth = layout.panel ?? 300;
  const margin = layout.margin;

  const [activeProjectId, setActiveProjectId] = useState<string | null>(initialProjectId);
  const [projectTitle, setProjectTitle] = useState(initialTitle ?? '');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const effectiveKeyboardInset = isMobile ? keyboardInset : 0;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const initialApplied = useRef(false);

  const { saveState, retry: retrySave } = useLocalAutosave(editor, projectTitle);

  const panelCollapsed = useEditorUi((state) => state.panelCollapsed);
  const toggleCollapsed = useEditorUi((state) => state.togglePanel);
  const activeTab = useEditorUi((state) => state.activeTab);
  const openTab = useEditorUi((state) => state.openTab);
  const sheet = useEditorUi((state) => state.sheet);
  const openSheet = useEditorUi((state) => state.openSheet);
  const closeSheet = useEditorUi((state) => state.closeSheet);
  const setModeUi = useEditorUi((state) => state.setMode);
  const setSelectionUi = useEditorUi((state) => state.setSelection);
  const setZoomUi = useEditorUi((state) => state.setZoom);
  const setFitModeUi = useEditorUi((state) => state.setFitMode);
  const setTextEditingUi = useEditorUi((state) => state.setTextEditing);
  const fitMode = useEditorUi((state) => state.fitMode);
  const fitModeRef = useRef(fitMode);
  const leftTab: RailTab = (activeTab ?? 'templates') as RailTab;

  const canvasDisplayWidth = editor.snapshot.width * editor.snapshot.zoom * editor.snapshot.displayScale;
  const canvasDisplayHeight = editor.snapshot.height * editor.snapshot.zoom * editor.snapshot.displayScale;
  const isEmpty = editor.snapshot.ready && editor.snapshot.objectCount === 0;

  useEffect(() => {
    fitModeRef.current = fitMode;
  }, [fitMode]);

  useEffect(() => setModeUi(breakpoint.mode), [breakpoint.mode, setModeUi]);

  useEffect(() => {
    if (!editor.snapshot.ready || initialApplied.current) return;
    initialApplied.current = true;
    void (async () => {
      await Promise.resolve();
      try {
        if (initialDocument) {
          await editor.loadDocument(initialDocument);
        } else if (initialFormat) {
          editor.setFormat(initialFormat);
        }
        if (initialTab) openTab(initialTab);
      } catch {
        setNotice(messages['error.projectLoad']);
      }
    })();
  }, [editor, editor.loadDocument, editor.setFormat, editor.snapshot.ready, initialDocument, initialFormat, initialTab, openTab]);

  useEffect(() => {
    setSelectionUi({
      type: selectionTypeFor(editor.snapshot.selectedType, editor.snapshot.selectedCount),
      ids: [],
      locked: editor.snapshot.selectedLocked,
    });
  }, [editor.snapshot.selectedType, editor.snapshot.selectedCount, editor.snapshot.selectedLocked, setSelectionUi]);

  useEffect(() => setTextEditingUi(editor.snapshot.textEditing), [editor.snapshot.textEditing, setTextEditingUi]);

  useEffect(() => {
    if (!isMobile && sheet.open) closeSheet();
  }, [closeSheet, isMobile, sheet.open]);

  useEffect(() => {
    const visualViewport = window.visualViewport;
    if (!visualViewport || !isMobile) return;
    const update = () => {
      const inset = Math.max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop);
      setKeyboardInset(Math.round(inset));
    };
    update();
    visualViewport.addEventListener('resize', update);
    visualViewport.addEventListener('scroll', update);
    return () => {
      visualViewport.removeEventListener('resize', update);
      visualViewport.removeEventListener('scroll', update);
    };
  }, [isMobile]);

  /**
   * Ajuste la page dans la zone visible en respectant la marge du mode
   * (32 bureau, 24 tablette, 16 mobile — UI_SPEC.md §9.2). Le recadrage
   * automatique s'arrête dès que l'utilisateur a zoomé manuellement.
   */
  const applyFit = useCallback(() => {
    const viewport = document.querySelector<HTMLElement>('[data-testid="canvas-viewport"]');
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    fitToViewport({
      width: Math.max(0, rect.width - margin * 2),
      height: Math.max(0, rect.height - margin * 2 - effectiveKeyboardInset),
    });
    setFitModeUi(true);
  }, [effectiveKeyboardInset, fitToViewport, margin, setFitModeUi]);

  useEffect(() => {
    const viewport = document.querySelector<HTMLElement>('[data-testid="canvas-viewport"]');
    if (!viewport) return;

    const recalc = () => {
      if (!fitModeRef.current) return;
      applyFit();
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [
    applyFit,
    editor.snapshot.ready,
    editor.snapshot.width,
    editor.snapshot.height,
    effectiveKeyboardInset,
  ]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Pont de test de l'audit UI : actif uniquement quand le harnais demande
  // explicitement un accès par localStorage.e2e === '1' (UI_AUDIT.md §1.2).
  useEffect(() => {
    let enabled = false;
    try {
      enabled = window.localStorage.getItem('e2e') === '1';
    } catch {
      enabled = false;
    }
    if (!enabled) return;
    const testWindow = window as unknown as {
      __EDITOR_TEST__?: {
        getState: () => ReturnType<typeof editor.getTestState>;
        addText: (text?: string) => string;
        selectById: (id: string) => void;
      };
    };
    testWindow.__EDITOR_TEST__ = {
      getState: () => editor.getTestState(),
      addText: (text) => editor.addText(text),
      selectById: (id) => editor.selectById(id),
    };
    return () => {
      delete testWindow.__EDITOR_TEST__;
    };
  }, [editor]);

  // Ctrl+molette : zoom de la vue par paliers continus bornés 10–800 % (§9.2).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      editor.zoomAroundPoint(editor.snapshot.zoom * factor, event.clientX, event.clientY);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [editor]);

  useCanvasGestures(stageRef, editor, {
    onEmptyTap: () => {
      editor.clearSelection();
      if (sheet.open) closeSheet();
    },
    onDoubleTapEmpty: () => {
      if (useEditorUi.getState().fitMode) {
        editor.setZoom(2);
        setZoomUi(2);
      } else {
        editor.setZoom(1);
        setZoomUi(1);
        applyFit();
      }
    },
    onLongPress: () => {
      if (editor.snapshot.selectedCount > 0) openSheet('selection');
    },
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (shortcutsOpen || document.querySelector('[role="dialog"]')) return;
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target?.closest('input, textarea, select, [contenteditable="true"]'));
      const modifier = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      const inCanvas =
        target === document.body ||
        target?.tagName === 'CANVAS' ||
        Boolean(target?.closest('[data-testid="canvas-stage"]'));

      if (modifier && (key === 's' || key === 'd' || key === 'g' || key === 'u')) {
        event.preventDefault();
        if (typing) return;
        if (key === 's') {
          window.dispatchEvent(new CustomEvent('editor:save'));
          return;
        }
        if (key === 'd') {
          if (editor.snapshot.selectedCount > 0) void editor.duplicateSelected();
          return;
        }
        if (key === 'g') {
          if (event.shiftKey) editor.ungroupSelected();
          else editor.groupSelected();
          return;
        }
        if (key === 'u') {
          if (inCanvas) editor.updateSelected({ underline: !editor.snapshot.selectedUnderline });
          return;
        }
        return;
      }

      if (typing) return;

      if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (event.key === 'Escape' && inCanvas) {
        editor.clearSelection();
        return;
      }
      if (modifier && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) void editor.redo();
        else void editor.undo();
        return;
      }
      if (modifier && key === 'a') {
        event.preventDefault();
        editor.selectAll();
        return;
      }
      if (modifier && key === '0') {
        event.preventDefault();
        applyFit();
        return;
      }
      if (modifier && key === '1') {
        event.preventDefault();
        editor.setZoom(1);
        return;
      }
      if (modifier && (key === '=' || key === '+')) {
        event.preventDefault();
        const currentPercent = Math.round(editor.snapshot.zoom * 100);
        const next = ZOOM_PERCENT_STEPS.find((step) => step > currentPercent) ?? 800;
        editor.setZoom(next / 100);
        return;
      }
      if (modifier && (key === '-' || key === '_')) {
        event.preventDefault();
        const currentPercent = Math.round(editor.snapshot.zoom * 100);
        const previous = [...ZOOM_PERCENT_STEPS].reverse().find((step) => step < currentPercent) ?? 10;
        editor.setZoom(previous / 100);
        return;
      }
      // Tab ne cycle les objets que lorsque le canvas lui-même a le focus :
      // depuis le corps de page, la traversal clavier normale reste active
      // (parcours vers « Télécharger », UI_SPEC.md §27).
      const canvasFocused =
        target?.tagName === 'CANVAS' || Boolean(target?.closest('[data-testid="canvas-stage"]'));
      if (canvasFocused && event.key === 'Tab') {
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
      if (inCanvas && (event.key === 'Delete' || event.key === 'Backspace')) {
        // deleteSelected lit la sélection directement sur le canvas et ne
        // fait rien sans sélection : aucun garde-fou sur le snapshot React
        // (asynchrone) pour éviter une suppression manquée après selectById.
        event.preventDefault();
        editor.deleteSelected();
        return;
      }
      if (inCanvas && key === 't' && !modifier && !event.altKey) {
        event.preventDefault();
        editor.addText();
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
      } else if (modifier && event.shiftKey && key === 'x' && inCanvas) {
        event.preventDefault();
        editor.updateSelected({ linethrough: !editor.snapshot.selectedLinethrough });
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyFit, editor, shortcutsOpen]);

  function openRail(item: RailItem) {
    if (!panelCollapsed && activeTab === item.id) {
      toggleCollapsed();
      return;
    }
    openTab(item.id);
    if (isMobile) openSheet(item.id, 'full');
  }

  function newDesign() {
    editor.clearCanvas();
    setProjectTitle('');
    setActiveProjectId(null);
  }

  function runDialogEvent(name: 'editor:save' | 'editor:export' | 'editor:publish') {
    if (sheet.open) closeSheet();
    window.dispatchEvent(new CustomEvent(name));
  }

  function openTool(kind: string) {
    if (!kind) {
      closeSheet();
      return;
    }
    openSheet(kind, 'peek');
    if (RAIL_ITEMS.some((item) => item.id === kind)) openTab(kind as RailTab);
  }

  function renderSheetContent(kind: string | null) {
    if (!kind) return null;
    if (kind === 'file') {
      return (
        <div className="space-y-2">
          <label className="block text-sm text-ink">
            <span className="mb-1 block text-xs text-muted">{messages['top.projectName']}</span>
            <input
              aria-label={messages['top.projectName']}
              value={projectTitle}
              maxLength={80}
              onChange={(event) => setProjectTitle(event.target.value)}
              placeholder={messages['top.untitled']}
              className="h-11 w-full rounded-md border border-line bg-surface px-3 text-base text-ink"
            />
          </label>
          <Button variant="secondary" fullWidth onClick={() => runDialogEvent('editor:save')}>
            {messages['file.save']}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => runDialogEvent('editor:export')}>
            {messages['file.export']}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => runDialogEvent('editor:publish')}>
            {messages['file.publish']}
          </Button>
          <button
            type="button"
            onClick={() => {
              newDesign();
              closeSheet();
            }}
            className="h-11 w-full rounded-md bg-surface-hover text-sm font-medium text-ink"
          >
            {messages['file.new']}
          </button>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              openTab('projects');
            }}
            className="h-11 w-full rounded-md bg-surface-hover text-sm font-medium text-ink"
          >
            {messages['file.openRecent']}
          </button>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              setDownloadOpen(true);
            }}
            className="h-11 w-full rounded-md bg-surface-hover text-sm font-medium text-ink"
          >
            {messages['file.download']}
          </button>
          <div className="rounded-md border border-line p-2">
            <ResizeMenu editor={editor} mode={mode} onNotice={setNotice} />
          </div>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              setShortcutsOpen(true);
            }}
            className="h-11 w-full rounded-md bg-surface-hover text-sm font-medium text-ink"
          >
            {messages['top.shortcuts']}
          </button>
        </div>
      );
    }
    if (kind === 'selection') {
      return (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              editor.selectAll();
              closeSheet();
            }}
            className="h-11 rounded-md bg-surface-hover text-sm text-ink"
          >
            {messages['shortcuts.selectAll']}
          </button>
          <button
            type="button"
            onClick={() => {
              editor.alignSelected('centerX');
              closeSheet();
            }}
            className="h-11 rounded-md bg-surface-hover text-sm text-ink"
          >
            {messages['align.title']}
          </button>
        </div>
      );
    }
    return <Properties editor={editor} />;
  }

  function renderLeftPanel() {
    switch (leftTab) {
      case 'templates':
        return <TemplatesPanel editor={editor} mode={mode} onNotice={setNotice} />;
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

  const createPanel = renderLeftPanel();

  return (
    <div
      className="editor-shell flex min-h-0 flex-1 flex-col"
      data-panel-collapsed={panelCollapsed}
      data-text-editing={editor.snapshot.textEditing}
      style={
        {
          '--keyboard-inset': `${effectiveKeyboardInset}px`,
          '--header-h': `${layout.header}px`,
          '--rail-w': `${layout.rail ?? 0}px`,
          '--panel-w': `${panelCollapsed ? 0 : panelWidth}px`,
          '--contextbar-h': `${layout.contextBar ?? 48}px`,
          '--bottombar-h': `${layout.bottomBar ?? 44}px`,
          '--workspace-margin': `${margin}px`,
        } as CSSProperties
      }
    >
      <TopBar
        editor={editor}
        title={projectTitle}
        onTitleChange={setProjectTitle}
        saveState={saveState}
        onRetrySave={retrySave}
        resize={<ResizeMenu editor={editor} mode={mode} onNotice={setNotice} />}
        downloadMenu={
          <DownloadMenu
            editor={editor}
            mode={mode}
            title={projectTitle}
            onNotice={setNotice}
            detailed
            open={downloadOpen}
            onOpenChange={setDownloadOpen}
          />
        }
        onNewDesign={newDesign}
        onOpenProjects={() => openRail(RAIL_ITEMS[6])}
        onOpenUploads={() => openRail(RAIL_ITEMS[3])}
        onSave={() => runDialogEvent('editor:save')}
        onExport={() => runDialogEvent('editor:export')}
        onPublish={() => runDialogEvent('editor:publish')}
        onDownload={() => setDownloadOpen(true)}
        onShortcuts={() => setShortcutsOpen(true)}
        onReport={() => router.push('/signaler')}
        onMobileMenu={() => openSheet('file', 'peek')}
      />

      <div
        className="relative grid min-h-0 flex-1 overflow-hidden"
        style={{
          gridTemplateColumns: isMobile
            ? 'minmax(0,1fr)'
            : panelOverlay
              ? `${layout.rail}px minmax(0,1fr)`
              : `${layout.rail}px ${panelCollapsed ? 0 : panelWidth}px minmax(0,1fr)`,
        }}
      >
        {showRail ? (
        <nav
          data-testid="rail"
          data-editor-rail
          role="tablist"
          aria-label="Outils de l’éditeur"
          aria-orientation="vertical"
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            const tabs = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
            );
            const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
            if (index === -1) return;
            event.preventDefault();
            const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
            tabs[(next + tabs.length) % tabs.length]?.focus();
          }}
          style={{ width: layout.rail }}
          className="flex shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-line bg-surface py-2 [scrollbar-width:none]"
        >
          <span className="mb-2 text-2xs font-bold uppercase tracking-widest text-muted">Studio</span>
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !panelCollapsed && activeTab === item.id;
            return (
              <button
                key={item.id}
                data-testid={`rail-tab-${item.id}`}
                type="button"
                role="tab"
                title={item.label}
                aria-label={item.legacyLabel ?? item.label}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => openRail(item)}
                style={{ width: (layout.rail ?? 72) - 8 }}
                className={cn(
                  'flex min-h-16 shrink-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-2xs font-semibold text-gray-600 transition hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-500',
                  active && 'bg-primary-tint text-brand-700'
                )}
              >
                <Icon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        ) : null}

        {!isMobile ? (
        <aside
          data-testid="side-panel"
          aria-label="Panneau de création"
          style={
            panelOverlay
              ? {
                  position: 'absolute',
                  left: layout.rail,
                  top: 0,
                  bottom: 0,
                  width: panelCollapsed ? 0 : panelWidth,
                  zIndex: 'var(--z-panel)',
                }
              : { width: panelCollapsed ? 0 : panelWidth }
          }
          className="flex min-w-0 flex-col overflow-hidden border-r border-line bg-surface shadow-e2 transition-[width] duration-[var(--dur-panel)] ease-brand"
        >
          <div className="min-h-0 min-w-[280px] flex-1 overflow-y-auto overflow-x-hidden px-4 pb-4 pt-4">
            <div id={`panel-${leftTab}`} data-testid={`panel-${leftTab}`} className="min-w-0">
              {createPanel}
            </div>
          </div>
        </aside>
        ) : null}

        {showRail ? (
        <button
          type="button"
          data-testid="panel-collapse-handle"
          aria-label={panelCollapsed ? messages['top.expandPanel'] : messages['top.collapsePanel']}
          title={panelCollapsed ? messages['top.expandPanel'] : messages['top.collapsePanel']}
          onClick={toggleCollapsed}
          style={{ left: (layout.rail ?? 0) + (panelCollapsed ? 0 : panelWidth) - 8 }}
          className="absolute top-1/2 z-[var(--z-panel)] flex h-[72px] w-4 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-line bg-surface text-muted hover:bg-surface-hover"
        >
          {panelCollapsed ? (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          ) : (
            <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          )}
        </button>
        ) : null}

        <section aria-label="Espace de travail" className="flex min-h-0 min-w-0 flex-1 flex-col">
          {showContext ? (
            <ContextBar editor={editor} resize={<ResizeMenu editor={editor} mode={mode} onNotice={setNotice} />} />
          ) : null}

          {editor.snapshot.error ? (
            <p
              role="alert"
              className="mx-3 mt-3 rounded-md border border-danger/40 bg-surface px-4 py-3 text-sm text-danger shadow-e1"
            >
              {editor.snapshot.error}
            </p>
          ) : null}

          {notice ? (
            <p role="status" data-testid="toast" className="px-3 pt-2 text-xs text-muted">
              {notice}
            </p>
          ) : null}

          <div
            ref={stageRef}
            data-testid="canvas-stage"
            data-object-count={editor.snapshot.objectCount}
            data-canvas-width={editor.snapshot.width}
            data-canvas-height={editor.snapshot.height}
            className="relative min-h-0 flex-1 overflow-hidden bg-workspace pb-[calc(var(--toolbar-mobile-h)+env(safe-area-inset-bottom))] md:pb-0"
          >
            <EditorCanvas
              canvasRef={editor.canvasElementRef}
              width={editor.snapshot.width}
              height={editor.snapshot.height}
              ready={editor.snapshot.ready}
              displayScale={editor.snapshot.displayScale}
              zoom={editor.snapshot.zoom}
              transparent={editor.snapshot.transparent || mode === 'sticker'}
              guides={editor.snapshot.guides}
              overlay={
                <>
                  {isEmpty ? (
                    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-6 text-center text-muted">
                      <p className="text-lg font-semibold text-ink">{messages['empty.title']}</p>
                      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
                        <Button variant="secondary" className="h-9 px-3 text-sm" onClick={() => openRail(RAIL_ITEMS[0])}>
                          {messages['empty.pickTemplate']}
                        </Button>
                        <Button variant="secondary" className="h-9 px-3 text-sm" onClick={() => editor.addText()}>
                          {messages['empty.addText']}
                        </Button>
                        <Button variant="secondary" className="h-9 px-3 text-sm" onClick={() => openRail(RAIL_ITEMS[3])}>
                          {messages['empty.importImage']}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  <SelectionOverlay
                    editor={editor}
                    containerWidth={canvasDisplayWidth}
                    containerHeight={canvasDisplayHeight}
                  />
                </>
              }
            />
          </div>

          {showBottom ? (
            <BottomBar editor={editor} onShortcuts={() => setShortcutsOpen(true)} onFit={applyFit} />
          ) : null}
        </section>
      </div>

      {isMobile ? (
        <>
          <MobileToolbar editor={editor} activeSheet={sheet.kind} onOpenTool={openTool} onNotice={setNotice} />
          {sheet.open && sheet.kind ? (
            <BottomSheet
              open
              onOpenChange={(open) => {
                if (!open) closeSheet();
              }}
              title={sheetTitle(sheet.kind)}
              snap={sheet.snap}
              dataTestId={sheet.kind === 'selection' ? 'context-sheet' : 'bottom-sheet'}
              variant={SETTING_SHEETS.has(sheet.kind) ? 'settings' : 'navigation'}
              onSnapChange={(next) => openSheet(sheet.kind ?? '', next)}
            >
              {SETTING_SHEETS.has(sheet.kind) ? (
                renderSheetContent(sheet.kind)
              ) : (
                <div id={`panel-${leftTab}`} data-testid={`panel-${leftTab}`} className="min-w-0">
                  {createPanel}
                </div>
              )}
            </BottomSheet>
          ) : null}
        </>
      ) : null}

      <SaveDialog
        editor={editor}
        mode={mode}
        initialProjectId={initialProjectId}
        initialTitle={initialTitle}
        skipUrlLoad={Boolean(initialDocument || initialFormat)}
      />
      <ExportDialog editor={editor} mode={mode} />
      <PublishDialog editor={editor} mode={mode} />

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} title={messages['shortcuts.title']}>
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
          <li>{messages['shortcuts.save']}</li>
          <li>{messages['shortcuts.duplicate']}</li>
          <li>{messages['shortcuts.help']}</li>
          <li>{messages['shortcuts.browser']}</li>
          <li>{messages['shortcuts.deselect']}</li>
        </ul>
      </Dialog>
    </div>
  );
}
