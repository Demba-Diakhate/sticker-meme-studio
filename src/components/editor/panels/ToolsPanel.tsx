'use client';

import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { Crop, FlipHorizontal, ImageUp, ScanFace, WandSparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';

function ToolCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-18 items-center gap-3 rounded-xl border border-line p-3 hover:bg-surface-hover">
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold text-ink">{title}</p>
        <p className="text-sm text-muted">{description}</p>
        <div className="mt-2 flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

export function ToolsPanel({
  editor,
  onNotice,
}: {
  editor: EditorApi;
  onNotice: (message: string) => void;
}) {
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const hasImage = editor.snapshot.layers.some((layer) =>
    layer.type.toLowerCase().includes('image')
  );
  const hasSelection = editor.snapshot.selectedCount > 0;

  async function replace(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await editor.replaceSelectedImage(file);
  }

  function outline() {
    if (!hasSelection) {
      onNotice(messages['tools.selectImageFirst']);
      return;
    }
    editor.updateSelected({
      stroke: '#FFFFFF',
      strokeWidth: Math.max(8, Math.round(editor.snapshot.width * 0.012)),
      paintFirst: 'stroke',
    });
  }

  return (
    <div className="space-y-3">
      <input
        ref={replaceRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="sr-only"
        aria-label={messages['tools.replace']}
        onChange={(event) => void replace(event)}
      />
      <ToolCard
        icon={<ScanFace className="h-6 w-6" />}
        title={messages['tools.removeBg']}
        description={messages['tools.removeBgHint']}
      >
        <Button variant="secondary" disabled>
          {messages['tools.unavailable']}
        </Button>
      </ToolCard>
      <ToolCard
        icon={<WandSparkles className="h-6 w-6" />}
        title={messages['tools.stickerOutline']}
        description={messages['tools.stickerOutlineHint']}
      >
        <Button variant="secondary" onClick={outline} disabled={!editor.snapshot.ready}>
          {messages['common.apply']}
        </Button>
      </ToolCard>
      <ToolCard
        icon={<Crop className="h-6 w-6" />}
        title={messages['tools.crop']}
        description={messages['tools.cropHint']}
      >
        <Button variant="secondary" disabled>
          {messages['tools.unavailable']}
        </Button>
      </ToolCard>
      <ToolCard
        icon={<ImageUp className="h-6 w-6" />}
        title={messages['tools.replace']}
        description={messages['tools.replaceHint']}
      >
        <Button
          variant="secondary"
          disabled={!hasImage || !editor.snapshot.ready}
          onClick={() => replaceRef.current?.click()}
        >
          {messages['file.import']}
        </Button>
      </ToolCard>
      <ToolCard
        icon={<FlipHorizontal className="h-6 w-6" />}
        title={messages['tools.flip']}
        description={messages['tools.flipHint']}
      >
        <Button
          variant="secondary"
          disabled={!hasSelection}
          onClick={() => editor.flipSelected('x')}
        >
          {messages['context.flipH']}
        </Button>
        <Button
          variant="secondary"
          disabled={!hasSelection}
          onClick={() => editor.flipSelected('y')}
        >
          {messages['context.flipV']}
        </Button>
      </ToolCard>
    </div>
  );
}
