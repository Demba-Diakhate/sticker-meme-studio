'use client';

import { EditorCanvas } from './EditorCanvas';
import { ExportDialog } from './ExportDialog';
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
import type { EditorMode } from '@/types/editor';

/**
 * Composition de l'éditeur. Toutes les commandes viennent de `useEditor` :
 * aucun panneau n'importe Fabric.js directement.
 */
export function EditorLayout({ mode }: { mode: EditorMode }) {
  const editor = useEditor({ mode });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <Toolbar editor={editor} mode={mode} />
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <SaveDialog editor={editor} mode={mode} />
          <ExportDialog editor={editor} mode={mode} />
          <PublishDialog editor={editor} mode={mode} />
        </div>
      </div>

      {editor.snapshot.error ? (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {editor.snapshot.error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[260px_minmax(0,1fr)_320px]">
        <div className="order-2 space-y-4 xl:order-1">
          <Sidebar editor={editor} mode={mode} />
          <TextControls editor={editor} />
          <ShapeControls editor={editor} />
          <ImageControls editor={editor} />
        </div>

        <div className="order-1 min-w-0 space-y-4 xl:order-2">
          <EditorCanvas
            canvasRef={editor.canvasElementRef}
            width={editor.snapshot.width}
            height={editor.snapshot.height}
            ready={editor.snapshot.ready}
          />
          <Properties editor={editor} />
        </div>

        <div className="order-3 space-y-4">
          <Layers editor={editor} />
          <History editor={editor} />
        </div>
      </div>
    </div>
  );
}
