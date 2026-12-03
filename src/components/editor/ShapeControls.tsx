'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { EditorApi } from '@/hooks/use-editor';

const SHAPES = [
  { id: 'rect', label: 'Rectangle' },
  { id: 'circle', label: 'Cercle' },
  { id: 'triangle', label: 'Triangle' },
] as const;

export function ShapeControls({ editor }: { editor: EditorApi }) {
  const [color, setColor] = useState('#8b5cf6');
  const disabled = !editor.snapshot.ready;

  return (
    <section aria-label="Ajouter une forme" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-e1">
      <h2 className="text-sm font-semibold text-ink">Formes</h2>
      <label className="flex items-center justify-between gap-3 text-xs text-muted">
        Couleur des formes
        <input
          type="color"
          value={color}
          onChange={(event) => setColor(event.target.value)}
          className="h-9 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1"
          aria-label="Couleur des formes"
        />
      </label>
      <div className="grid grid-cols-3 gap-2">
        {SHAPES.map((shape) => (
          <Button
            key={shape.id}
            variant="secondary"
            className="px-2 py-2 text-xs"
            disabled={disabled}
            onClick={() => editor.addShape(shape.id, color)}
          >
            {shape.label}
          </Button>
        ))}
      </div>
    </section>
  );
}
