'use client';

import { Field } from '@/components/ui/Field';
import { TEXT_ALIGNMENTS } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { EditorApi } from '@/hooks/use-editor';
import type { ShadowValue } from '@/types/editor';

const DEFAULT_SHADOW: ShadowValue = { color: '#000000', blur: 8, offsetX: 2, offsetY: 2 };

/** Convertit une couleur sérialisée par Fabric en valeur utilisable par input[type=color]. */
function toColorInputValue(value: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/.exec(value);
  if (!rgb) return '#000000';
  return `#${rgb
    .slice(1, 4)
    .map((part) => Number(part).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function Properties({ editor }: { editor: EditorApi }) {
  const { snapshot } = editor;
  const hasSelection = snapshot.selectedCount > 0;
  const isText = snapshot.selectedType !== null && snapshot.selectedType.toLowerCase().includes('text');
  const shadow = snapshot.selectedShadow;

  // Les champs sont contrôlés par le canvas via `defaultValue` et remontés quand
  // la sélection change : aucune copie locale d'état à synchroniser dans un effet.
  const fieldKey = [
    snapshot.selectedIndex,
    snapshot.selectedText,
    snapshot.selectedFill,
    snapshot.selectedFontSize,
    snapshot.selectedOpacity,
    snapshot.selectedTextAlign,
    snapshot.selectedStroke,
    snapshot.selectedStrokeWidth,
    shadow ? JSON.stringify(shadow) : 'no-shadow',
  ].join('|');

  function updateShadow(patch: Partial<ShadowValue>) {
    editor.updateSelected({ shadow: { ...(shadow ?? DEFAULT_SHADOW), ...patch } });
  }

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

          <div className="space-y-2 text-sm text-slate-200">
            <span className="block">Alignement</span>
            <div className="flex gap-1" role="group" aria-label="Alignement du texte">
              {TEXT_ALIGNMENTS.map((alignment) => (
                <button
                  key={alignment}
                  type="button"
                  disabled={!isText || snapshot.selectedLocked}
                  aria-pressed={snapshot.selectedTextAlign === alignment}
                  onClick={() => editor.updateSelected({ textAlign: alignment })}
                  className={cn(
                    'flex-1 rounded-lg border px-2 py-2 text-xs transition disabled:opacity-40',
                    snapshot.selectedTextAlign === alignment
                      ? 'border-violet-400 bg-violet-500/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  )}
                >
                  {alignment === 'left' ? 'Gauche' : alignment === 'center' ? 'Centre' : 'Droite'}
                </button>
              ))}
            </div>
          </div>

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

          <div className="space-y-2 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                defaultChecked={snapshot.selectedStroke.length > 0}
                disabled={snapshot.selectedLocked}
                onChange={(event) =>
                  editor.updateSelected(
                    event.target.checked ? { stroke: '#000000', strokeWidth: 2 } : { strokeWidth: 0 }
                  )
                }
                className="size-4 accent-violet-500"
              />
              Contour
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="color"
                aria-label="Couleur du contour"
                defaultValue={toColorInputValue(snapshot.selectedStroke || '#000000')}
                disabled={snapshot.selectedLocked || snapshot.selectedStroke.length === 0}
                onBlur={(event) => editor.updateSelected({ stroke: event.target.value })}
                className="h-10 w-full cursor-pointer rounded-lg border border-white/10 bg-slate-950/60 p-1"
              />
              <Field
                label="Épaisseur (px)"
                name="object-stroke-width"
                type="number"
                min={0}
                max={30}
                defaultValue={snapshot.selectedStrokeWidth || 2}
                disabled={snapshot.selectedLocked || snapshot.selectedStroke.length === 0}
                onBlur={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value)) editor.updateSelected({ strokeWidth: value });
                }}
              />
            </div>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                defaultChecked={shadow !== null}
                disabled={snapshot.selectedLocked}
                onChange={(event) => editor.updateSelected({ shadow: event.target.checked ? DEFAULT_SHADOW : null })}
                className="size-4 accent-violet-500"
              />
              Ombre
            </label>
            {shadow ? (
              <div className="grid gap-2 sm:grid-cols-4">
                <input
                  type="color"
                  aria-label="Couleur de l’ombre"
                  defaultValue={toColorInputValue(shadow.color)}
                  disabled={snapshot.selectedLocked}
                  onBlur={(event) => updateShadow({ color: event.target.value })}
                  className="h-10 w-full cursor-pointer rounded-lg border border-white/10 bg-slate-950/60 p-1"
                />
                <Field
                  label="Flou"
                  name="shadow-blur"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={shadow.blur}
                  disabled={snapshot.selectedLocked}
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    if (Number.isFinite(value)) updateShadow({ blur: value });
                  }}
                />
                <Field
                  label="Décalage X"
                  name="shadow-offset-x"
                  type="number"
                  min={-100}
                  max={100}
                  defaultValue={shadow.offsetX}
                  disabled={snapshot.selectedLocked}
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    if (Number.isFinite(value)) updateShadow({ offsetX: value });
                  }}
                />
                <Field
                  label="Décalage Y"
                  name="shadow-offset-y"
                  type="number"
                  min={-100}
                  max={100}
                  defaultValue={shadow.offsetY}
                  disabled={snapshot.selectedLocked}
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    if (Number.isFinite(value)) updateShadow({ offsetY: value });
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
