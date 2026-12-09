'use client';

import type { ReactNode } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Copy,
  Ellipsis,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { cn } from '@/lib/utils/cn';

type SelectionOverlayProps = {
  editor: EditorApi;
  containerWidth: number;
  containerHeight: number;
  /** Sur mobile, « Plus » ouvre la feuille de menu contextuel (§16.3). */
  onOpenContextMenu?: () => void;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function MiniButton({
  label,
  onClick,
  testId,
  children,
}: {
  label: string;
  onClick: () => void;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <IconButton label={label} data-testid={testId} onClick={onClick} className="h-9 w-9 rounded-md">
      {children}
    </IconButton>
  );
}

/** Mini-barre flottante au-dessus de la sélection (UI_SPEC.md §11.3). */
export function SelectionOverlay({ editor, containerWidth, containerHeight, onOpenContextMenu }: SelectionOverlayProps) {
  const { snapshot } = editor;
  const bounds = snapshot.selectedBounds;
  const canShow =
    snapshot.selectedCount > 0 &&
    Boolean(bounds) &&
    !snapshot.textEditing &&
    !snapshot.isTransforming &&
    snapshot.guides.length === 0;
  if (!bounds) return null;

  const scale = Math.max(0.1, snapshot.zoom * snapshot.displayScale);
  const centerX = (bounds.left + bounds.width / 2) * scale;
  const top = bounds.top * scale;
  const bottom = (bounds.top + bounds.height) * scale;
  const above = top >= 52;
  const left = clamp(centerX - 66, 8, containerWidth - 140);
  const vertical = above ? top - 44 : bottom + 8;

  return (
    <div
      aria-label="Actions de sélection"
      className={cn(
        'absolute z-[var(--z-popover)] flex h-11 items-center gap-0.5 rounded-lg border border-line bg-surface px-1 shadow-e2 transition-opacity duration-100',
        canShow ? 'opacity-100' : 'pointer-events-none opacity-0 delay-150'
      )}
      style={{ left, top: clamp(vertical, 8, containerHeight - 40) }}
    >
      <MiniButton
        testId="qa-lock"
        label={snapshot.selectedLocked ? messages['selection.unlock'] : messages['selection.lock']}
        onClick={() => editor.toggleLockSelected()}
      >
        {snapshot.selectedLocked ? (
          <Unlock aria-hidden="true" className="size-4" strokeWidth={1.75} />
        ) : (
          <Lock aria-hidden="true" className="size-4" strokeWidth={1.75} />
        )}
      </MiniButton>
      <MiniButton
        testId="qa-duplicate"
        label={messages['selection.duplicate']}
        onClick={() => void editor.duplicateSelected()}
      >
        <Copy aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </MiniButton>
      <MiniButton testId="qa-delete" label={messages['selection.delete']} onClick={() => editor.deleteSelected()}>
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </MiniButton>
      {onOpenContextMenu ? (
        <IconButton
          label={messages['selection.more']}
          data-testid="qa-more"
          onClick={onOpenContextMenu}
          onPointerDown={(event) => {
            // Le clic tactile peut être rétargeté au canvas si la mini-barre
            // se re-rend entre pointerup et click : ouvrir dès le toucher
            // (le clic souris/clavier reste géré par onClick).
            if (event.pointerType === 'touch') {
              event.preventDefault();
              onOpenContextMenu();
            }
          }}
          className="h-9 w-9 rounded-md"
        >
          <Ellipsis aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </IconButton>
      ) : (
      <Popover
        side="bottom"
        align="end"
        className="w-[280px]"
        trigger={
          <IconButton label={messages['selection.more']} data-testid="qa-more" className="h-9 w-9 rounded-md">
            <Ellipsis aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </IconButton>
        }
      >
        <p className="mb-2 text-sm font-semibold">{messages['align.title']}</p>
        <div className="grid grid-cols-4 gap-1">
          <IconButton label={messages['context.alignLeft']} onClick={() => editor.alignSelected('left')}>
            <AlignLeft className="size-4" />
          </IconButton>
          <IconButton
            label={messages['context.alignCenterX']}
            onClick={() => editor.alignSelected('centerX')}
          >
            <AlignCenterHorizontal className="size-4" />
          </IconButton>
          <IconButton
            label={messages['context.alignRight']}
            onClick={() => editor.alignSelected('right')}
          >
            <AlignRight className="size-4" />
          </IconButton>
          <IconButton
            label={messages['context.alignCenterY']}
            onClick={() => editor.alignSelected('centerY')}
          >
            <AlignCenterVertical className="size-4" />
          </IconButton>
        </div>
        <p className="mb-2 mt-4 text-sm font-semibold">{messages['context.organize']}</p>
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
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => editor.flipSelected('x')}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-surface-hover text-xs text-ink"
          >
            <FlipHorizontal aria-hidden="true" className="size-4" />
            {messages['context.flipH']}
          </button>
          <button
            type="button"
            onClick={() => editor.flipSelected('y')}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-surface-hover text-xs text-ink"
          >
            <FlipVertical aria-hidden="true" className="size-4" />
            {messages['context.flipV']}
          </button>
        </div>
      </Popover>
      )}
    </div>
  );
}
