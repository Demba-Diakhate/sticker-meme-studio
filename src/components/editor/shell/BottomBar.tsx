'use client';

import { useEffect, useState } from 'react';
import { CircleHelp, Maximize2, Minimize2, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import { messages } from '@/config/messages.fr.ts';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { Separator } from '@/components/ui/Separator';
import { useEditorUi } from '@/features/editor/ui-store.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { cn } from '@/lib/utils/cn';

/** Paliers de zoom de la spec, de 10 % à 800 % (UI_SPEC.md §9.2). */
const ZOOM_STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 8] as const;

type BottomBarProps = {
  editor: EditorApi;
  onShortcuts: () => void;
  onFit: () => void;
};

/**
 * Barre du bas de 44 px : ajuster, zoom, plein écran et aide (UI_SPEC.md §5).
 * Le compteur de pages reste masqué tant que l'édition multipage n'existe pas.
 */
export function BottomBar({ editor, onShortcuts, onFit }: BottomBarProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const setZoomUi = useEditorUi((state) => state.setZoom);
  const setFitMode = useEditorUi((state) => state.setFitMode);
  const fitMode = useEditorUi((state) => state.fitMode);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const zoomPercent = Math.round(editor.snapshot.zoom * 100);

  function applyZoom(value: number) {
    editor.setZoom(value);
    setZoomUi(value);
    setFitMode(false);
  }

  function fit() {
    editor.fitToViewport();
    setZoomUi(editor.snapshot.zoom, false);
    setFitMode(true);
    onFit();
  }

  function step(direction: -1 | 1) {
    const current = editor.snapshot.zoom;
    const ordered = direction > 0 ? ZOOM_STEPS : [...ZOOM_STEPS].reverse();
    const next =
      ordered.find((value) => (direction > 0 ? value > current + 0.001 : value < current - 0.001)) ??
      current;
    applyZoom(next);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  }

  return (
    <footer
      data-testid="bottom-bar"
      aria-label="État de l’éditeur"
      className="flex h-[var(--bottombar-h)] shrink-0 items-center justify-between gap-2 border-t border-line bg-surface px-3 text-xs text-muted"
    >
      <div className="flex min-w-0 items-center gap-0.5">
        <IconButton label={messages['top.fit']} disabled={fitMode} onClick={fit}>
          <Scan aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </IconButton>
        <IconButton
          label={messages['top.zoomOut']}
          disabled={zoomPercent <= 10}
          onClick={() => step(-1)}
        >
          <ZoomOut aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </IconButton>

        <Popover
          side="top"
          align="center"
          trigger={
            <button
              type="button"
              data-testid="zoom-percent"
              aria-label={messages['zoom.title']}
              title={messages['zoom.title']}
              data-tabular
              className="inline-flex h-8 min-w-16 items-center justify-center gap-1 rounded-md px-2 text-xs font-semibold text-ink hover:bg-surface-hover"
            >
              {zoomPercent} %
            </button>
          }
        >
          <p className="mb-2 text-sm font-semibold text-ink">{messages['zoom.title']}</p>
          <div className="grid grid-cols-4 gap-1" role="group" aria-label={messages['zoom.title']}>
            {ZOOM_STEPS.map((value) => {
              const selected = Math.round(value * 100) === zoomPercent;
              return (
                <button
                  key={value}
                  type="button"
                  aria-checked={selected}
                  role="radio"
                  onClick={() => applyZoom(value)}
                  className={cn(
                    'h-9 rounded-md text-xs font-medium hover:bg-surface-hover',
                    selected ? 'bg-primary-tint text-brand-700' : 'text-ink'
                  )}
                >
                  {Math.round(value * 100)} %
                </button>
              );
            })}
          </div>
          <Separator orientation="horizontal" className="my-3" />
          <button
            type="button"
            onClick={fit}
            aria-pressed={fitMode}
            className="h-9 w-full rounded-md bg-surface-hover text-sm font-medium text-ink hover:bg-surface-active"
          >
            {messages['top.fit']}
          </button>
          <button
            type="button"
            onClick={() => applyZoom(1)}
            className="mt-1 h-9 w-full rounded-md text-sm font-medium text-ink hover:bg-surface-hover"
          >
            {messages['zoom.hundred']}
          </button>
        </Popover>

        <IconButton
          label={messages['top.zoomIn']}
          disabled={zoomPercent >= 800}
          onClick={() => step(1)}
        >
          <ZoomIn aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </IconButton>
      </div>

      <div className="flex items-center gap-0.5">
        <IconButton
          label={fullscreen ? messages['top.exitFullscreen'] : messages['top.fullscreen']}
          onClick={toggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Maximize2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          )}
        </IconButton>
        <IconButton label={messages['top.shortcuts']} onClick={onShortcuts}>
          <CircleHelp aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </IconButton>
      </div>
    </footer>
  );
}
