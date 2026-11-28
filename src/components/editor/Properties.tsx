'use client';

import { Field } from '@/components/ui/Field';
import type { EditorApi } from '@/hooks/use-editor';

/** Convertit une couleur sérialisée par Fabric en valeur utilisable par input[type=color]. */
function toColorInputValue(value: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/.exec(value);
  if (!rgb) return '#ffffff';
  return `#${rgb
    .slice(1, 4)
    .map((part) => Number(part).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function Properties({ editor }: { editor: EditorApi }) {
  const { snapshot } = editor;
  const hasSelection = snapshot.selectedCount > 0;
  const isText = snapshot.selectedType !== null && snapshot.selectedType.includes('Text');

  // Les champs sont contrôlés par le canvas via `defaultValue` et remontés quand
  // la sélection change : aucune copie locale d'état à synchroniser dans un effet.
  const fieldKey = [
    snapshot.selectedIndex,
    snapshot.selectedText,
    snapshot.selectedFill,
    snapshot.selectedFontSize,
    snapshot.selectedOpacity,
  ].join('|');

  return (
    <section aria-label="Propriétés de l’élément sélectionné" className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-white">Propriétés</h2>
        <p className="truncate text-xs text-slate-400" aria-live="polite">
          {hasSelection ? (snapshot.selectedType ?? 'Sélection multiple') : 'Aucune sélection'}
        </p>
      </div>

      {!hasSelection ? (
        <p className="mt-3 text-xs text-slate-400">
          Sélectionnez un élément sur le canvas ou dans la liste des calques pour le modifier.
        </p>
      ) : (
        <div key={fieldKey} className="mt-4 grid gap-3 sm:grid-cols-2">
          {isText ? (
            <Field
              label="Texte"
              name="object-text"
              defaultValue={snapshot.selectedText}
              maxLength={500}
              onBlur={(event) => editor.updateSelected({ text: event.target.value })}
              disabled={snapshot.selectedLocked}
            />
          ) : null}

          <label className="space-y-2 text-sm text-slate-200">
            <span className="block">Couleur</span>
            <input
              type="color"
              defaultValue={toColorInputValue(snapshot.selectedFill)}
              onBlur={(event) => editor.updateSelected({ fill: event.target.value })}
              disabled={snapshot.selectedLocked}
              className="h-11 w-full cursor-pointer rounded-xl border border-white/10 bg-slate-950/60 p-1"
            />
          </label>

          {isText ? (
            <Field
              label="Taille (px)"
              name="object-font-size"
              type="number"
              min={8}
              max={240}
              defaultValue={snapshot.selectedFontSize}
              onBlur={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) editor.updateSelected({ fontSize: value });
              }}
              disabled={snapshot.selectedLocked}
            />
          ) : null}

          <label className="space-y-2 text-sm text-slate-200">
            <span className="flex items-center justify-between gap-2">
              <span>Opacité</span>
              <span className="text-xs text-slate-400">{Math.round(snapshot.selectedOpacity * 100)} %</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              defaultValue={snapshot.selectedOpacity}
              onPointerUp={(event) => editor.updateSelected({ opacity: Number(event.currentTarget.value) })}
              onKeyUp={(event) => editor.updateSelected({ opacity: Number(event.currentTarget.value) })}
              disabled={snapshot.selectedLocked}
              className="h-11 w-full accent-violet-500"
            />
          </label>
        </div>
      )}
    </section>
  );
}
