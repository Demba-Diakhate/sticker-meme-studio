'use client';

import {
  AlignCenter,
  Bold,
  ChevronDown,
  Copy,
  Droplet,
  FolderOpen,
  ImagePlus,
  Italic,
  LayoutTemplate,
  Lock,
  PaintBucket,
  Palette,
  Settings2,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Unlock,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { IconButton } from '@/components/ui/IconButton';
import type { EditorApi } from '@/hooks/use-editor';

type MobileToolbarProps = {
  editor: EditorApi;
  activeSheet: string | null;
  onOpenTool: (kind: string) => void;
  onNotice: (message: string) => void;
};

type TileProps = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  testId?: string;
};

function ToolTile({ label, icon: Icon, onClick, active, disabled, testId }: TileProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-14 w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-2xs font-semibold text-muted transition hover:bg-surface-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-[56px]"
    >
      <Icon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
      <span className="line-clamp-2 text-center leading-tight">{label}</span>
      {active ? <span aria-hidden="true" className="sr-only">✓</span> : null}
    </button>
  );
}

const NAV_TOOLS: Array<{ kind: string; label: string; icon: LucideIcon }> = [
  { kind: 'templates', label: messages['nav.templates'], icon: LayoutTemplate },
  { kind: 'elements', label: messages['nav.elements'], icon: Shapes },
  { kind: 'text', label: messages['nav.text'], icon: Type },
  { kind: 'uploads', label: messages['nav.uploads'], icon: ImagePlus },
  { kind: 'background', label: messages['nav.background'], icon: PaintBucket },
  { kind: 'tools', label: messages['nav.tools'], icon: WandSparkles },
  { kind: 'projects', label: messages['nav.projects'], icon: FolderOpen },
];

function selectionKind(editor: EditorApi): string {
  const { selectedCount, selectedType } = editor.snapshot;
  if (selectedCount === 0) return 'none';
  if (selectedCount > 1 || selectedType === 'ActiveSelection') return 'multi';
  const value = (selectedType ?? '').toLowerCase();
  if (value.includes('text')) return 'text';
  if (value.includes('image')) return 'image';
  if (value.includes('active')) return 'multi';
  return 'shape';
}

function ToolRow({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-full min-w-0 items-stretch gap-1 overflow-x-auto px-2 [scrollbar-width:none] overscroll-x-contain [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

/** Barre d’outils mobile à trois états (UI_SPEC.md §16.4). */
export function MobileToolbar({ editor, activeSheet, onOpenTool, onNotice }: MobileToolbarProps) {
  const { snapshot } = editor;
  const kind = selectionKind(editor);
  const state = snapshot.textEditing ? 'C' : kind === 'none' ? 'A' : 'B';
  const isLocked = snapshot.selectedLocked;
  const unavailable = () => onNotice(messages['tools.unavailable']);

  const openSetting = (setting: string) => {
    if (snapshot.textEditing) editor.exitTextEditing();
    onOpenTool(setting);
  };

  const selectionTools = (): TileProps[] => {
    const common: TileProps[] = [
      {
        label: isLocked ? messages['common.unlock'] : messages['common.lock'],
        icon: isLocked ? Unlock : Lock,
        onClick: () => editor.toggleLockSelected(),
        active: isLocked,
        testId: 'mobile-tool-lock',
      },
      {
        label: messages['common.duplicate'],
        icon: Copy,
        onClick: () => void editor.duplicateSelected(),
        testId: 'mobile-tool-duplicate',
      },
      {
        label: messages['common.delete'],
        icon: Trash2,
        onClick: () => editor.deleteSelected(),
        testId: 'mobile-tool-delete',
      },
    ];

    if (kind === 'text') {
      return [
        {
          label: messages['mobile.editText'],
          icon: Type,
          onClick: () => editor.editSelectedText(),
          testId: 'mobile-tool-edit',
        },
        {
          label: messages['context.font'],
          icon: Type,
          onClick: () => openSetting('font'),
          testId: 'mobile-tool-font',
        },
        {
          label: messages['context.fontSize'],
          icon: SlidersHorizontal,
          onClick: () => openSetting('font-size'),
          testId: 'mobile-tool-size',
        },
        {
          label: messages['context.color'],
          icon: Palette,
          onClick: () => openSetting('color'),
          testId: 'mobile-tool-color',
        },
        {
          label: messages['context.bold'],
          icon: Bold,
          onClick: () =>
            editor.updateSelected({ fontWeight: snapshot.selectedFontWeight === 'bold' ? 'normal' : 'bold' }),
          active: snapshot.selectedFontWeight === 'bold',
          testId: 'mobile-tool-style',
        },
        {
          label: messages['context.italic'],
          icon: Italic,
          onClick: () =>
            editor.updateSelected({ fontStyle: snapshot.selectedFontStyle === 'italic' ? 'normal' : 'italic' }),
          active: snapshot.selectedFontStyle === 'italic',
        },
        {
          label: messages['context.underline'],
          icon: Underline,
          onClick: () => editor.updateSelected({ underline: !snapshot.selectedUnderline }),
          active: snapshot.selectedUnderline,
        },
        {
          label: messages['context.strikethrough'],
          icon: Strikethrough,
          onClick: () => editor.updateSelected({ linethrough: !snapshot.selectedLinethrough }),
          active: snapshot.selectedLinethrough,
        },
        {
          label: messages['context.align'],
          icon: AlignCenter,
          onClick: () => openSetting('align'),
          testId: 'mobile-tool-align',
        },
        {
          label: messages['context.spacing'],
          icon: SlidersHorizontal,
          onClick: () => openSetting('spacing'),
          testId: 'mobile-tool-spacing',
        },
        {
          label: messages['context.effects'],
          icon: Sparkles,
          onClick: () => openSetting('effects'),
          testId: 'mobile-tool-effects',
        },
        {
          label: messages['context.position'],
          icon: Settings2,
          onClick: () => openSetting('position'),
          testId: 'mobile-tool-position',
        },
        {
          label: messages['context.opacity'],
          icon: Droplet,
          onClick: () => openSetting('opacity'),
          testId: 'mobile-tool-transparency',
        },
        ...common,
      ];
    }

    if (kind === 'image') {
      return [
        {
          label: messages['common.edit'],
          icon: SlidersHorizontal,
          onClick: () => openSetting('edit-image'),
        },
        {
          label: messages['mobile.removeBackground'],
          icon: Sparkles,
          onClick: () => openSetting('tools'),
        },
        { label: messages['context.stroke'], icon: Palette, onClick: () => openSetting('stroke') },
        { label: messages['tools.crop'], icon: Settings2, onClick: () => openSetting('tools') },
        {
          label: messages['tools.flip'],
          icon: Shapes,
          onClick: () => editor.flipSelected('x'),
        },
        { label: messages['context.position'], icon: Settings2, onClick: () => openSetting('position') },
        { label: messages['context.opacity'], icon: Droplet, onClick: () => openSetting('opacity') },
        { label: messages['mobile.replaceImage'], icon: ImagePlus, onClick: () => openSetting('uploads') },
        ...common,
      ];
    }

    if (kind === 'multi') {
      return [
        { label: messages['mobile.group'], icon: Shapes, onClick: unavailable, disabled: true },
        { label: messages['align.title'], icon: AlignCenter, onClick: () => openSetting('align') },
        { label: messages['context.position'], icon: Settings2, onClick: () => openSetting('position') },
        { label: messages['context.opacity'], icon: Droplet, onClick: () => openSetting('opacity') },
        common[2],
      ];
    }

    return [
      { label: messages['context.color'], icon: Palette, onClick: () => openSetting('color') },
      { label: messages['context.stroke'], icon: Palette, onClick: () => openSetting('stroke') },
      { label: messages['context.effects'], icon: Sparkles, onClick: () => openSetting('effects') },
      { label: messages['tools.flip'], icon: Shapes, onClick: () => editor.flipSelected('x') },
      { label: messages['context.position'], icon: Settings2, onClick: () => openSetting('position') },
      { label: messages['context.opacity'], icon: Droplet, onClick: () => openSetting('opacity') },
      ...common,
    ];
  };

  if (state === 'C') {
    return (
      <div
        data-testid="text-edit-bar"
        data-mobile-toolbar
        data-text-edit-bar
        aria-label={messages['mobile.textEditing']}
        className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] flex h-[var(--toolbar-mobile-h)] items-stretch border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-e2 md:hidden"
      >
        <div className="flex min-w-0 flex-1 items-stretch gap-1 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TilePropsButton
            label={messages['context.font']}
            icon={Type}
            onClick={() => onOpenTool('font')}
          />
          <TilePropsButton
            label={messages['context.fontSize']}
            icon={SlidersHorizontal}
            onClick={() => onOpenTool('font-size')}
          />
          <TilePropsButton
            label={messages['context.color']}
            icon={Palette}
            onClick={() => onOpenTool('color')}
          />
          <TilePropsButton
            label={messages['context.bold']}
            icon={Bold}
            onClick={() =>
              editor.updateSelected({
                fontWeight: snapshot.selectedFontWeight === 'bold' ? 'normal' : 'bold',
              })
            }
          />
          <TilePropsButton
            label={messages['context.italic']}
            icon={Italic}
            onClick={() =>
              editor.updateSelected({
                fontStyle: snapshot.selectedFontStyle === 'italic' ? 'normal' : 'italic',
              })
            }
          />
          <TilePropsButton
            label={messages['context.underline']}
            icon={Underline}
            onClick={() => editor.updateSelected({ underline: !snapshot.selectedUnderline })}
          />
          <TilePropsButton
            label={messages['context.align']}
            icon={AlignCenter}
            onClick={() => onOpenTool('align')}
          />
          <TilePropsButton
            label={messages['context.spacing']}
            icon={SlidersHorizontal}
            onClick={() => onOpenTool('spacing')}
          />
          <TilePropsButton
            label={messages['context.effects']}
            icon={Sparkles}
            onClick={() => onOpenTool('effects')}
          />
        </div>
        <button
          type="button"
          data-testid="text-edit-done"
          onClick={() => editor.exitTextEditing()}
          className="h-11 shrink-0 self-center px-4 text-base font-semibold text-brand-700"
        >
          {messages['common.done']}
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="mobile-toolbar"
      data-mobile-toolbar
      aria-label={messages['mobile.textEditing']}
      className="fixed inset-x-0 bottom-0 z-[var(--z-sheet)] h-[var(--toolbar-mobile-h)] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-e2 md:hidden"
    >
      <ToolRow>
        {state === 'A' ? (
          NAV_TOOLS.map(({ kind: toolKind, label, icon }) => (
            <ToolTile
              key={toolKind}
              testId={`mobile-tool-${toolKind}`}
              label={label}
              icon={icon}
              onClick={() => onOpenTool(toolKind)}
              active={activeSheet === toolKind}
            />
          ))
        ) : (
          <>
            <IconButton
              label={messages['mobile.closeSelection']}
              data-testid="mobile-tool-close-selection"
              onClick={() => {
                editor.clearSelection();
                onOpenTool('');
              }}
              className="h-11 w-11 shrink-0 self-center"
            >
              <ChevronDown aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
            </IconButton>
            {selectionTools().map((tool) => (
              <ToolTile
                key={tool.label}
                label={tool.label}
                icon={tool.icon}
                onClick={tool.onClick}
                active={tool.active}
                disabled={tool.disabled}
                testId={tool.testId}
              />
            ))}
          </>
        )}
      </ToolRow>
    </div>
  );
}

function TilePropsButton({ label, icon: Icon, onClick }: TileProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-2xs font-semibold text-muted hover:bg-surface-hover hover:text-ink"
    >
      <Icon aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
      <span className="line-clamp-2 text-center leading-tight">{label}</span>
    </button>
  );
}
