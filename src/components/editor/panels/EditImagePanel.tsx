'use client';

import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { messages, type MessageKey } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import type { ImageAdjustments } from '@/types/editor';
import { PanelSection } from './PanelParts';

type AdjustKey = keyof Required<ImageAdjustments>;

const FIELDS: ReadonlyArray<{ key: AdjustKey; testId: string; labelKey: MessageKey }> = [
  { key: 'brightness', testId: 'adjust-brightness', labelKey: 'editImage.brightness' },
  { key: 'contrast', testId: 'adjust-contrast', labelKey: 'editImage.contrast' },
  { key: 'saturation', testId: 'adjust-saturation', labelKey: 'editImage.saturation' },
  { key: 'warmth', testId: 'adjust-warmth', labelKey: 'editImage.warmth' },
  { key: 'blur', testId: 'adjust-blur', labelKey: 'editImage.blur' },
];

/**
 * Panneau « Modifier l’image » (UI_SPEC.md §11.2) : cinq réglages numériques
 * (−100 à 100) appliqués aux images sélectionnées, validés avec Entrée.
 */
export function EditImagePanel({
  editor,
  onBack,
}: {
  editor: EditorApi;
  onBack: () => void;
}) {
  const current = editor.snapshot.selectedAdjustments ?? {};
  const [values, setValues] = useState<Record<AdjustKey, string>>({
    brightness: String(Math.round(current.brightness ?? 0)),
    contrast: String(Math.round(current.contrast ?? 0)),
    saturation: String(Math.round(current.saturation ?? 0)),
    warmth: String(Math.round(current.warmth ?? 0)),
    blur: String(Math.round(current.blur ?? 0)),
  });

  function apply() {
    const parsed: Required<ImageAdjustments> = {
      brightness: Number(values.brightness) || 0,
      contrast: Number(values.contrast) || 0,
      saturation: Number(values.saturation) || 0,
      warmth: Number(values.warmth) || 0,
      blur: Number(values.blur) || 0,
    };
    editor.applyImageAdjustments(parsed);
  }

  return (
    <div className="space-y-5">
      <Button
        type="button"
        variant="secondary"
        fullWidth
        data-testid="panel-back"
        className="h-11"
        onClick={onBack}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {messages['editImage.back']}
      </Button>

      <PanelSection title={messages['context.editImage']}>
        <div className="space-y-3">
          {FIELDS.map((field) => (
            <Field
              key={field.key}
              label={messages[field.labelKey]}
              data-testid={field.testId}
              name={field.testId}
              type="number"
              min={-100}
              max={100}
              value={values[field.key]}
              onChange={(event) =>
                setValues((state) => ({ ...state, [field.key]: event.target.value }))
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  apply();
                }
              }}
              onBlur={apply}
            />
          ))}
          <p className="text-xs text-muted">{messages['editImage.applyHint']}</p>
        </div>
      </PanelSection>
    </div>
  );
}
