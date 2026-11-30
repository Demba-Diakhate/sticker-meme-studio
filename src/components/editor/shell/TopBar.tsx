'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Keyboard,
  MoreHorizontal,
  Redo2,
  Undo2,
  Upload,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { messages } from '@/config/messages.fr.ts';
import { IconButton } from '@/components/ui/IconButton';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/Menu';
import { Tooltip, TooltipProvider } from '@/components/ui/Tooltip';
import type { EditorApi } from '@/hooks/use-editor';

type TopBarProps = {
  editor: EditorApi;
  pageTitle: string;
  title: string;
  onTitleChange: (value: string) => void;
  account: ReactNode;
  resize: ReactNode;
  downloadMenu: ReactNode;
  onNewDesign: () => void;
  onOpenProjects: () => void;
  onOpenUploads: () => void;
  onDownload: () => void;
  onShortcuts: () => void;
  onMobileMenu: () => void;
};

/** Barre supérieure de 56 px (UI_SPEC.md §6). */
export function TopBar({
  editor,
  pageTitle,
  title,
  onTitleChange,
  account,
  resize,
  downloadMenu,
  onNewDesign,
  onOpenProjects,
  onOpenUploads,
  onDownload,
  onShortcuts,
  onMobileMenu,
}: TopBarProps) {
  const { snapshot } = editor;

  return (
    <TooltipProvider>
      <header
        data-editor-header
        className="flex h-[var(--header-h)] shrink-0 items-center gap-2 border-b border-line bg-surface pl-[calc(0.75rem+env(safe-area-inset-left))] pr-[calc(0.75rem+env(safe-area-inset-right))]"
      >
        <Tooltip label={messages['top.home']}>
          <Link
            href="/"
            aria-label={messages['top.home']}
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-base font-semibold text-on-brand shadow-e1 hover:bg-primary-hover sm:grid"
          >
            MS
          </Link>
        </Tooltip>

        <Link
          href="/"
          aria-label={messages['common.back']}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-ink hover:bg-surface-hover sm:hidden"
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
        </Link>

        <h1 className="hidden shrink-0 text-base font-semibold tracking-display text-ink sm:block">
          {pageTitle}
        </h1>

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
            <MenuItem icon={<Keyboard className="h-4 w-4" />} shortcut="?" onSelect={onShortcuts}>
              {messages['top.shortcuts']}
            </MenuItem>
          </MenuContent>
        </Menu>
        </div>

        <span className="flex min-w-0 flex-1 items-center justify-center sm:hidden" aria-live="polite">
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-success" strokeWidth={2} />
          <span className="sr-only">{messages['save.ready']}</span>
        </span>

        <div className="hidden shrink-0 lg:block">{resize}</div>

        <div className="shrink-0 [&_button]:max-[379px]:size-11 [&_button]:max-[379px]:justify-center [&_button]:max-[379px]:px-0">
          {downloadMenu}
        </div>

        <div className="flex shrink-0 items-center gap-1">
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

        <span className="hidden shrink-0 items-center gap-1 text-xs text-muted xl:inline-flex">
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-success" strokeWidth={2} />
          {messages['save.ready']}
        </span>

        <div className="hidden min-w-0 flex-1 justify-center px-2 sm:flex">
          <input
            aria-label={messages['top.projectName']}
            value={title}
            maxLength={80}
            onChange={(event) => onTitleChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            placeholder={messages['top.untitled']}
            className="h-9 w-full min-w-10 max-w-80 rounded-md border border-transparent bg-transparent px-2 text-center text-base font-medium text-ink placeholder:text-muted hover:border-line focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30"
          />
        </div>

        <div className="hidden shrink-0 sm:block">{account}</div>
      </header>
    </TooltipProvider>
  );
}
