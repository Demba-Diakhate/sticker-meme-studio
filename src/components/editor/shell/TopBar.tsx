'use client';

import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileJson,
  FilePlus2,
  FolderOpen,
  Keyboard,
  Loader2,
  MoreHorizontal,
  Redo2,
  Share2,
  Save,
  Undo2,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { IconButton } from '@/components/ui/IconButton';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { Tooltip, TooltipProvider } from '@/components/ui/Tooltip';
import type { EditorApi } from '@/hooks/use-editor';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

type TopBarProps = {
  editor: EditorApi;
  title: string;
  onTitleChange: (value: string) => void;
  saveState: SaveState;
  onRetrySave: () => void;
  resize: ReactNode;
  downloadMenu: ReactNode;
  onNewDesign: () => void;
  onOpenProjects: () => void;
  onOpenUploads: () => void;
  onSave: () => void;
  onExport: () => void;
  onPublish: () => void;
  onDownload: () => void;
  onShortcuts: () => void;
  onReport: () => void;
  onMobileMenu: () => void;
};

type SaveIndicatorProps = {
  state: SaveState;
  onRetry: () => void;
};

function SaveIndicator({ state, onRetry }: SaveIndicatorProps) {
  const config: Record<SaveState, { label: string; icon: LucideIcon; spinning?: boolean }> = {
    idle: { label: messages['save.ready'], icon: Check },
    saving: { label: messages['save.saving'], icon: Loader2, spinning: true },
    saved: { label: messages['save.saved'], icon: Check },
    failed: { label: messages['save.failed'], icon: AlertTriangle },
  };
  const { label, icon: Icon, spinning } = config[state];

  const content = (
    <>
      <Icon
        aria-hidden="true"
        className={cnIcon(state, spinning)}
        strokeWidth={2}
      />
      <span className="hidden whitespace-nowrap xl:inline">{label}</span>
    </>
  );

  if (state === 'failed') {
    return (
      <button
        type="button"
        data-testid="save-status"
        onClick={onRetry}
        title={label}
        aria-label={label}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-xs font-medium text-danger hover:bg-danger/10"
      >
        {content}
      </button>
    );
  }

  return (
    <span
      data-testid="save-status"
      className="inline-flex h-8 shrink-0 items-center gap-1.5 px-1.5 text-xs text-muted"
      title={label}
      aria-live="polite"
    >
      {content}
    </span>
  );
}

function cnIcon(state: SaveState, spinning?: boolean): string {
  const tone =
    state === 'failed'
      ? 'text-danger'
      : state === 'saved'
        ? 'text-success'
        : state === 'saving'
          ? 'text-muted'
          : 'text-muted';
  return ['h-3.5 w-3.5', tone, spinning ? 'animate-spin' : ''].filter(Boolean).join(' ');
}

/** Barre supérieure de 56 px (UI_SPEC.md §6). */
export function TopBar({
  editor,
  title,
  onTitleChange,
  saveState,
  onRetrySave,
  resize,
  downloadMenu,
  onNewDesign,
  onOpenProjects,
  onOpenUploads,
  onSave,
  onExport,
  onPublish,
  onDownload,
  onShortcuts,
  onReport,
  onMobileMenu,
}: TopBarProps) {
  const { snapshot } = editor;

  return (
    <TooltipProvider>
      <header
        data-testid="topbar"
        data-editor-header
        className="flex h-[var(--header-h)] shrink-0 items-center gap-2 border-b border-line bg-surface pl-[calc(0.75rem+env(safe-area-inset-left))] pr-[calc(0.75rem+env(safe-area-inset-right))]"
      >
        <Tooltip label={messages['top.home']}>
          <Link
            href="/"
            aria-label={messages['top.home']}
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-sm font-bold text-on-brand shadow-e1 hover:bg-primary-hover sm:grid"
          >
            MS
          </Link>
        </Tooltip>

        <Link
          href="/"
          data-testid="topbar-back"
          aria-label={messages['common.back']}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-ink hover:bg-surface-hover sm:hidden"
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
        </Link>

        <button
          type="button"
          aria-label={messages['top.file']}
          title={messages['top.file']}
          onClick={onMobileMenu}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-ink hover:bg-surface-hover sm:hidden"
        >
          <MoreHorizontal aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
        </button>

        <div className="hidden sm:block">
          <Menu>
            <MenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-3 text-base font-medium text-ink hover:bg-surface-hover"
              >
                {messages['top.file']}
                <ChevronDown aria-hidden="true" className="h-4 w-4 text-muted" strokeWidth={1.75} />
              </button>
            </MenuTrigger>
            <MenuContent align="start" className="w-[240px]">
              <MenuItem icon={<FilePlus2 className="h-4 w-4" />} onSelect={onNewDesign}>
                {messages['file.new']}
              </MenuItem>
              <MenuItem icon={<FolderOpen className="h-4 w-4" />} onSelect={onOpenProjects}>
                {messages['file.openRecent']}
              </MenuItem>
              <MenuItem
                icon={<Copy className="h-4 w-4" />}
                disabled={snapshot.selectedCount === 0}
                onSelect={() => void editor.duplicateSelected()}
              >
                {messages['file.duplicate']}
              </MenuItem>
              <MenuItem
                icon={<Upload className="h-4 w-4" />}
                shortcut="Ctrl+U"
                onSelect={onOpenUploads}
              >
                {messages['file.import']}
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<Download className="h-4 w-4" />} onSelect={onDownload}>
                {messages['file.download']}
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<Save className="h-4 w-4" />} shortcut="Ctrl+S" onSelect={onSave}>
                {messages['file.save']}
              </MenuItem>
              <MenuItem icon={<FileJson className="h-4 w-4" />} onSelect={onExport}>
                {messages['file.export']}
              </MenuItem>
              <MenuItem icon={<Share2 className="h-4 w-4" />} onSelect={onPublish}>
                {messages['file.publish']}
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<Keyboard className="h-4 w-4" />} shortcut="?" onSelect={onShortcuts}>
                {messages['top.shortcuts']}
              </MenuItem>
              <MenuItem icon={<AlertTriangle className="h-4 w-4" />} onSelect={onReport}>
                {messages['file.report']}
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:hidden">
          <IconButton
            label={messages['top.undo']}
            data-testid="undo"
            disabled={snapshot.historyCount <= 1}
            onClick={() => void editor.undo()}
          >
            <Undo2 aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
          </IconButton>
          <IconButton
            label={messages['top.redo']}
            data-testid="redo"
            disabled={snapshot.futureCount === 0}
            onClick={() => void editor.redo()}
          >
            <Redo2 aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
          </IconButton>
        </div>

        <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-2">
          <input
            key={title}
            aria-label={messages['top.projectName']}
            defaultValue={title}
            maxLength={80}
            onBlur={(event) => {
              const next = event.currentTarget.value.trim();
              onTitleChange(next);
              event.currentTarget.value = next;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.currentTarget.blur();
              } else if (event.key === 'Escape') {
                event.currentTarget.value = title;
                event.currentTarget.blur();
              }
            }}
            placeholder={messages['top.untitled']}
            className="hidden h-9 w-full min-w-0 max-w-[320px] rounded-md border border-transparent bg-transparent px-2 text-center text-base font-medium text-ink placeholder:text-muted hover:border-line focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30 sm:block"
          />
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <div className="hidden sm:flex">
            <Tooltip label={messages['top.undo']} shortcut="Ctrl+Z">
              <IconButton
                label={messages['top.undo']}
                disabled={snapshot.historyCount <= 1}
                onClick={() => void editor.undo()}
              >
                <Undo2 aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
              </IconButton>
            </Tooltip>
            <Tooltip label={messages['top.redo']} shortcut="Ctrl+⇧+Z">
              <IconButton
                label={messages['top.redo']}
                disabled={snapshot.futureCount === 0}
                onClick={() => void editor.redo()}
              >
                <Redo2 aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
              </IconButton>
            </Tooltip>
          </div>

          <SaveIndicator state={saveState} onRetry={onRetrySave} />

          <div className="hidden shrink-0 md:block">{resize}</div>

          <div className="shrink-0 [&_button]:max-[379px]:size-11 [&_button]:max-[379px]:justify-center [&_button]:max-[379px]:px-0">
            {downloadMenu}
          </div>
        </div>
      </header>
    </TooltipProvider>
  );
}
