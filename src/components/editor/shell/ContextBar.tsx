'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Bold,
  FlipHorizontal,
  FlipVertical,
  Italic,
  Minus,
  Palette,
  Plus,
  SlidersHorizontal,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { ColorPopover } from './ColorPopover';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { Slider } from '@/components/ui/Slider';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { message, messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { FONT_SIZE_STEPS, SELECTION_FONT_FAMILIES } from '@/lib/editor/constants';
import { cn } from '@/lib/utils/cn';
import type { ObjectBounds } from '@/types/editor';

type ContextBarProps = {
  editor: EditorApi;
  resize: ReactNode;
  onEditImage?: () => void;
  /** Paysage téléphone : la couleur s’ouvre en feuille latérale (§19.1). */
  onColorTap?: () => void;
};

type StylePatch = Parameters<EditorApi['updateSelected']>[0];

const FONT_OPTIONS = SELECTION_FONT_FAMILIES.map((font) => ({ value: font, label: font }));
const ALIGN_OPTIONS = [
  ['context.alignLeft', 'left'],
  ['context.alignCenterX', 'centerX'],
  ['context.alignRight', 'right'],
  ['context.alignTop', 'top'],
  ['context.alignCenterY', 'centerY'],
  ['context.alignBottom', 'bottom'],
] as const;

function ToolButton({
  label,
  pressed,
  onClick,
  testId,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <IconButton label={label} data-testid={testId} aria-pressed={pressed} onClick={onClick} className="h-9 w-9">
      {children}
    </IconButton>
  );
}

function stepFontSize(current: number, direction: 1 | -1): number {
  if (direction === 1) {
    return (
      FONT_SIZE_STEPS.find((size) => size > current) ??
      FONT_SIZE_STEPS[FONT_SIZE_STEPS.length - 1]
    );
  }
  return [...FONT_SIZE_STEPS].reverse().find((size) => size < current) ?? FONT_SIZE_STEPS[0];
}

function AlignIcon({ edge }: { edge: (typeof ALIGN_OPTIONS)[number][1] }) {
  if (edge === 'left') return <AlignLeft aria-hidden="true" className="size-4" />;
  if (edge === 'centerX') return <AlignCenterHorizontal aria-hidden="true" className="size-4" />;
  if (edge === 'right') return <AlignRight aria-hidden="true" className="size-4" />;
  if (edge === 'top') return <AlignLeft aria-hidden="true" className="size-4 rotate-90" />;
  if (edge === 'centerY') return <AlignCenterVertical aria-hidden="true" className="size-4" />;
  return <AlignRight aria-hidden="true" className="size-4 rotate-90" />;
}

function AlignmentButtons({ editor }: { editor: EditorApi }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {ALIGN_OPTIONS.map(([key, edge]) => (
        <IconButton key={key} label={messages[key]} onClick={() => editor.alignSelected(edge)}>
          <AlignIcon edge={edge} />
        </IconButton>
      ))}
    </div>
  );
}

function OpacityControl({ editor }: { editor: EditorApi }) {
  return (
    <Popover
      className="w-[240px]"
      trigger={
        <button
          type="button"
          data-testid="ctx-transparency"
          className="inline-flex h-9 shrink-0 items-center rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
        >
          {messages['context.opacity']}
        </button>
      }
    >
      <p className="mb-3 text-sm font-semibold">{messages['context.opacity']}</p>
      <Slider
        label={messages['context.opacity']}
        min={0}
        max={100}
        value={Math.round(editor.snapshot.selectedOpacity * 100)}
        suffix="%"
        onValueChange={(value) => editor.updateSelected({ opacity: value / 100 })}
      />
    </Popover>
  );
}

function PositionControl({
  editor,
  bounds,
}: {
  editor: EditorApi;
  bounds: ObjectBounds | null;
}) {
  return (
    <Popover
      className="w-[320px]"
      trigger={
        <button
          type="button"
          data-testid="ctx-position"
          className="inline-flex h-9 shrink-0 items-center rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
        >
          {messages['context.position']}
        </button>
      }
    >
      <Tabs defaultValue="organize">
        <TabsList>
          <TabsTrigger value="organize">{messages['context.organize']}</TabsTrigger>
          <TabsTrigger value="advanced">{messages['context.advanced']}</TabsTrigger>
        </TabsList>
        <TabsContent value="organize" className="pt-3">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['layer.forward', 'forward'],
                ['layer.backward', 'backward'],
                ['layer.front', 'front'],
                ['layer.back', 'back'],
              ] as const
            ).map(([key, direction]) => (
              <button
                key={key}
                type="button"
                onClick={() => editor.arrangeSelected(direction)}
                className="h-9 rounded-md bg-surface-hover text-xs text-ink"
              >
                {messages[key]}
              </button>
            ))}
          </div>
          <p className="mb-2 mt-4 text-xs font-semibold text-muted">{messages['align.title']}</p>
          <AlignmentButtons editor={editor} />
        </TabsContent>
        <TabsContent value="advanced" className="space-y-3 pt-3">
          <Slider
            label={messages['common.width']}
            min={1}
            max={4096}
            value={Math.round(bounds?.width ?? 0)}
            suffix={messages['common.unit.px']}
            onValueChange={(value) => editor.updateSelected({ width: value })}
          />
          <Slider
            label={messages['common.height']}
            min={1}
            max={4096}
            value={Math.round(bounds?.height ?? 0)}
            suffix={messages['common.unit.px']}
            onValueChange={(value) => editor.updateSelected({ height: value })}
          />
          <Slider
            label={messages['context.x']}
            min={-2048}
            max={4096}
            value={Math.round(bounds?.left ?? 0)}
            onValueChange={(value) => editor.updateSelected({ left: value })}
          />
          <Slider
            label={messages['context.y']}
            min={-2048}
            max={4096}
            value={Math.round(bounds?.top ?? 0)}
            onValueChange={(value) => editor.updateSelected({ top: value })}
          />
          <Slider
            label={messages['context.rotation']}
            min={-180}
            max={180}
            value={Math.round(editor.snapshot.selectedAngle)}
            suffix="°"
            onValueChange={(value) => editor.updateSelected({ angle: value })}
          />
        </TabsContent>
      </Tabs>
    </Popover>
  );
}

function SpacingControl({ editor }: { editor: EditorApi }) {
  const { snapshot } = editor;
  return (
    <Popover
      className="w-[280px]"
      trigger={
        <button
          type="button"
          data-testid="ctx-spacing"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {messages['context.spacing']}
        </button>
      }
    >
      <p className="mb-3 text-sm font-semibold">{messages['context.spacing']}</p>
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-xs text-muted">{messages['context.letterSpacing']}</p>
          <Slider
            label={messages['context.letterSpacing']}
            min={-50}
            max={500}
            value={Math.round(snapshot.selectedCharSpacing)}
            onValueChange={(value) => editor.updateSelected({ charSpacing: value })}
          />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted">{messages['context.lineHeight']}</p>
          <Slider
            label={messages['context.lineHeight']}
            min={0.5}
            max={3}
            step={0.05}
            value={snapshot.selectedLineHeight}
            onValueChange={(value) => editor.updateSelected({ lineHeight: value })}
          />
        </div>
        <button
          type="button"
          onClick={() => editor.updateSelected({ charSpacing: 0, lineHeight: 1.16 })}
          className="h-9 w-full rounded-md bg-surface-hover text-xs font-medium text-ink"
        >
          {messages['context.reset']}
        </button>
      </div>
    </Popover>
  );
}

function EffectsControl({ editor }: { editor: EditorApi }) {
  const { snapshot } = editor;
  const update = (patch: StylePatch) => editor.updateSelected(patch);
  return (
    <Popover
      className="w-[320px]"
      trigger={
        <button
          type="button"
          data-testid="ctx-effects"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
        >
          <Palette aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {messages['context.effects']}
        </button>
      }
    >
      <p className="mb-3 text-sm font-semibold">{messages['context.effects']}</p>
      <div className="mb-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => update({ shadow: null, strokeWidth: 0 })}
          className="h-14 rounded-md bg-surface-hover text-xs text-ink"
        >
          {messages['context.effect.none']}
        </button>
        <button
          type="button"
          onClick={() =>
            update({ shadow: { color: '#000000', blur: 8, offsetX: 2, offsetY: 2 } })
          }
          className="h-14 rounded-md bg-surface-hover text-xs text-ink"
        >
          {messages['context.effect.shadow']}
        </button>
        <button
          type="button"
          onClick={() => update({ stroke: '#FFFFFF', strokeWidth: 4 })}
          className="h-14 rounded-md bg-surface-hover text-xs text-ink"
        >
          {messages['context.effect.outline']}
        </button>
      </div>
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-xs text-muted">{messages['context.effect.outline']}</p>
          <Slider
            label={messages['context.effect.outline']}
            min={0}
            max={50}
            value={Math.round(snapshot.selectedStrokeWidth)}
            onValueChange={(value) => update({ strokeWidth: value })}
          />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted">{messages['context.effect.shadow']}</p>
          <Slider
            label={messages['context.effect.shadow']}
            min={0}
            max={100}
            value={snapshot.selectedShadow?.blur ?? 0}
            onValueChange={(value) =>
              update({
                shadow: {
                  color: snapshot.selectedShadow?.color ?? '#000000',
                  blur: value,
                  offsetX: snapshot.selectedShadow?.offsetX ?? 2,
                  offsetY: snapshot.selectedShadow?.offsetY ?? 2,
                },
              })
            }
          />
        </div>
      </div>
    </Popover>
  );
}

/** Barre contextuelle de 48 px, dont le contenu dépend de la sélection (UI_SPEC.md §11). */
export function ContextBar({ editor, resize, onEditImage, onColorTap }: ContextBarProps) {
  const { snapshot } = editor;
  // Aperçu de police au survol (§12.2) : la police choisie est restaurée si
  // le sélecteur se ferme sans sélection (Échap ou clic extérieur).
  const chosenFontRef = useRef<string | null>(null);
  const [fontOpen, setFontOpen] = useState(false);
  const type = snapshot.selectedType?.toLowerCase() ?? '';
  const isText = type.includes('text') && snapshot.selectedCount === 1;
  const isImage = type.includes('image') && snapshot.selectedCount === 1;
  const isShape =
    snapshot.selectedCount === 1 &&
    ['rect', 'circle', 'triangle', 'shape', 'path'].some((kind) => type.includes(kind));
  const multiple = snapshot.selectedCount > 1;
  const alignIndex = ['left', 'center', 'right'].indexOf(snapshot.selectedTextAlign);
  const AlignIconComponent = [AlignLeft, AlignCenter, AlignRight][Math.max(0, alignIndex)];
  const bounds = snapshot.selectedBounds;
  const color = snapshot.selectedFill.startsWith('#') ? snapshot.selectedFill : '#FFFFFF';

  return (
    <div
      data-testid="context-bar"
      aria-label="Barre contextuelle"
      className={cn(
        'flex h-[var(--contextbar-h,48px)] shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-surface px-3 [scrollbar-width:none]',
        snapshot.isTransforming && 'pointer-events-none opacity-70'
      )}
    >
      {snapshot.objectCount === 0 && snapshot.selectedCount === 0 ? (
        <div className="flex w-full items-center gap-3">
          <ColorPopover
            label={messages['context.background']}
            value={snapshot.transparent ? '' : color}
            onChange={(value) => editor.setBackgroundColor(value)}
          />
          <Switch
            label={messages['context.transparent']}
            checked={snapshot.transparent}
            onCheckedChange={(checked) => editor.setTransparent(checked)}
          />
          <div className="ml-auto">{resize}</div>
        </div>
      ) : null}

      {isText ? (
        <div className="flex items-center gap-1">
          <Popover
            contentTestId="font-picker"
            open={fontOpen}
            onOpenChange={(nextOpen) => {
              setFontOpen(nextOpen);
              if (!nextOpen && chosenFontRef.current && snapshot.selectedFontFamily !== chosenFontRef.current) {
                editor.updateSelected({ fontFamily: chosenFontRef.current });
              }
            }}
            trigger={
              <button
                type="button"
                data-testid="ctx-font"
                aria-label={messages['context.font']}
                title={messages['context.font']}
                onClick={() => {
                  chosenFontRef.current = snapshot.selectedFontFamily;
                }}
                className="inline-flex h-9 w-40 shrink-0 items-center justify-between gap-2 rounded-md border border-line px-2 text-sm text-ink hover:bg-surface-hover"
              >
                <span className="min-w-0 truncate">{snapshot.selectedFontFamily}</span>
                <span aria-hidden="true" className="text-muted">▾</span>
              </button>
            }
          >
            <div className="max-h-[320px] overflow-y-auto" role="listbox" aria-label={messages['context.font']}>
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === snapshot.selectedFontFamily}
                  data-testid="font-row"
                  data-font={option.value}
                  onMouseEnter={() => editor.updateSelected({ fontFamily: option.value })}
                  onClick={() => {
                    chosenFontRef.current = option.value;
                    editor.updateSelected({ fontFamily: option.value });
                    setFontOpen(false);
                  }}
                  style={{ fontFamily: option.value }}
                  className="flex min-h-11 w-full items-center rounded-md px-2 text-left text-base text-ink hover:bg-surface-hover"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Popover>
          <div className="flex h-9 items-center rounded-md border border-line-strong">
            <button
              type="button"
              data-testid="ctx-size-minus"
              aria-label={`${messages['context.fontSize']} −`}
              onClick={() =>
                editor.updateSelected({ fontSize: stepFontSize(snapshot.selectedFontSize, -1) })
              }
              className="grid size-8 place-items-center rounded-md text-ink hover:bg-surface-hover"
            >
              <Minus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
            <input
              data-testid="ctx-size-input"
              aria-label={messages['context.fontSize']}
              type="number"
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
              min={6}
              max={800}
              value={Math.round(snapshot.selectedFontSize)}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isFinite(value)) editor.updateSelected({ fontSize: value });
              }}
              className="h-8 w-12 border-x border-line bg-transparent text-center text-sm text-ink"
            />
            <button
              type="button"
              data-testid="ctx-size-plus"
              aria-label={`${messages['context.fontSize']} +`}
              onClick={() =>
                editor.updateSelected({ fontSize: stepFontSize(snapshot.selectedFontSize, 1) })
              }
              className="grid size-8 place-items-center rounded-md text-ink hover:bg-surface-hover"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          </div>
          {onColorTap ? (
            <button
              type="button"
              data-testid="ctx-color"
              aria-label={messages['context.color']}
              title={messages['context.color']}
              onClick={onColorTap}
              className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-md font-serif text-base font-bold text-ink hover:bg-surface-hover"
            >
              A
              <span className="mt-0.5 h-0.5 w-5 rounded" style={{ backgroundColor: color }} />
            </button>
          ) : (
            <ColorPopover
              label={messages['context.color']}
              value={color}
              onChange={(value) => editor.updateSelected({ fill: value })}
              trigger={
                <button
                  type="button"
                  data-testid="ctx-color"
                  aria-label={messages['context.color']}
                  title={messages['context.color']}
                  className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-md font-serif text-base font-bold text-ink hover:bg-surface-hover"
                >
                  A
                  <span className="mt-0.5 h-0.5 w-5 rounded" style={{ backgroundColor: color }} />
                </button>
              }
            />
          )}
          <ToolButton
            testId="ctx-bold"
            label={messages['context.bold']}
            pressed={snapshot.selectedFontWeight === 'bold'}
            onClick={() =>
              editor.updateSelected({
                fontWeight: snapshot.selectedFontWeight === 'bold' ? 'normal' : 'bold',
              })
            }
          >
            <Bold aria-hidden="true" className="size-4" strokeWidth={2} />
          </ToolButton>
          <ToolButton
            testId="ctx-italic"
            label={messages['context.italic']}
            pressed={snapshot.selectedFontStyle === 'italic'}
            onClick={() =>
              editor.updateSelected({
                fontStyle: snapshot.selectedFontStyle === 'italic' ? 'normal' : 'italic',
              })
            }
          >
            <Italic aria-hidden="true" className="size-4" strokeWidth={2} />
          </ToolButton>
          <ToolButton
            testId="ctx-underline"
            label={messages['context.underline']}
            pressed={snapshot.selectedUnderline}
            onClick={() => editor.updateSelected({ underline: !snapshot.selectedUnderline })}
          >
            <Underline aria-hidden="true" className="size-4" strokeWidth={2} />
          </ToolButton>
          <ToolButton
            testId="ctx-strike"
            label={messages['context.strikethrough']}
            pressed={snapshot.selectedLinethrough}
            onClick={() => editor.updateSelected({ linethrough: !snapshot.selectedLinethrough })}
          >
            <Strikethrough aria-hidden="true" className="size-4" strokeWidth={2} />
          </ToolButton>
          <ToolButton
            testId="ctx-case"
            label={messages['context.case']}
            onClick={() => {
              const current = snapshot.selectedText;
              let next = current.toUpperCase();
              if (current === next && /[A-ZÀ-ÖØ-Þ]/.test(current)) {
                next = current.toLowerCase();
              } else if (current === current.toLowerCase() && /[a-zà-öø-ÿ]/.test(current)) {
                next = current.charAt(0).toUpperCase() + current.slice(1);
              }
              editor.updateSelected({ text: next });
            }}
          >
            <span aria-hidden="true" className="text-xs font-bold leading-none">Aa</span>
          </ToolButton>
          <ToolButton
            testId="ctx-align"
            label={messages['context.align']}
            onClick={() => {
              const order = ['left', 'center', 'right'] as const;
              const current = order[Math.max(0, alignIndex)];
              editor.updateSelected({ textAlign: order[(order.indexOf(current) + 1) % 3] });
            }}
          >
            <AlignIconComponent aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </ToolButton>
          <SpacingControl editor={editor} />
          <EffectsControl editor={editor} />
          <PositionControl editor={editor} bounds={bounds} />
          <OpacityControl editor={editor} />
        </div>
      ) : null}

      {(isImage || isShape) && !multiple ? (
        <div className="flex items-center gap-1">
          {isImage ? (
            <button
              type="button"
              data-testid="ctx-edit-image"
              onClick={onEditImage}
              className="inline-flex h-9 shrink-0 items-center rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
            >
              {messages['context.editImage']}
            </button>
          ) : null}
          <ColorPopover
            label={messages['context.color']}
            value={color}
            onChange={(value) => editor.updateSelected({ fill: value })}
          />
          <ColorPopover
            label={messages['context.stroke']}
            value={snapshot.selectedStroke || '#FFFFFF'}
            onChange={(value) => editor.updateSelected({ stroke: value })}
          />
          <Popover
            className="w-[280px]"
            trigger={
              <button
                type="button"
                className="inline-flex h-9 shrink-0 items-center rounded-md px-2 text-xs font-medium text-ink hover:bg-surface-hover"
              >
                {messages['context.stroke']}
              </button>
            }
          >
            <Slider
              label={messages['context.stroke']}
              min={0}
              max={50}
              value={Math.round(snapshot.selectedStrokeWidth)}
              onValueChange={(value) => editor.updateSelected({ strokeWidth: value })}
            />
          </Popover>
          <ToolButton label={messages['context.flipH']} onClick={() => editor.flipSelected('x')}>
            <FlipHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </ToolButton>
          <ToolButton label={messages['context.flipV']} onClick={() => editor.flipSelected('y')}>
            <FlipVertical aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </ToolButton>
          <PositionControl editor={editor} bounds={bounds} />
          <OpacityControl editor={editor} />
        </div>
      ) : null}

      {multiple ? (
        <div className="flex items-center gap-1">
          <AlignmentButtons editor={editor} />
          <PositionControl editor={editor} bounds={bounds} />
          <OpacityControl editor={editor} />
          <span className="ml-2 shrink-0 text-xs text-muted">
            {message('selection.count', { count: snapshot.selectedCount })}
          </span>
        </div>
      ) : null}

      {snapshot.selectedCount === 0 && snapshot.objectCount > 0 ? (
        <p className="px-2 text-xs text-muted">{messages['text.canvasLabel']}</p>
      ) : null}
    </div>
  );
}
