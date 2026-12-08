'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Download } from 'lucide-react';
import { AdaptiveOverlay } from '@/components/ui/AdaptiveOverlay';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { Switch } from '@/components/ui/Switch';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import {
  applyWatermark,
  downloadDataUrl,
  downloadFileName,
  estimateDataUrlBytes,
  formatBytes,
} from '@/lib/download/data-url.ts';
import { EDITOR_LIMITS } from '@/lib/editor/constants.ts';
import type { EditorMode } from '@/types/editor';

export type DownloadKind = 'png' | 'jpg' | 'webp' | 'sticker-whatsapp' | 'sticker-telegram';

type Target = {
  format: 'png' | 'jpeg' | 'webp';
  width: number;
  height: number;
  transparent: boolean;
  limit: number | null;
  extension: string;
  sticker: boolean;
};

const KINDS: ReadonlyArray<{ value: DownloadKind; label: string; hint: string }> = [
  { value: 'png', label: 'PNG', hint: messages['export.pngHint'] },
  { value: 'jpg', label: 'JPG', hint: messages['export.jpgHint'] },
  { value: 'webp', label: 'WebP', hint: messages['export.webpHint'] },
  {
    value: 'sticker-whatsapp',
    label: messages['export.whatsapp'],
    hint: messages['export.whatsappHint'],
  },
  {
    value: 'sticker-telegram',
    label: messages['export.telegram'],
    hint: messages['export.telegramHint'],
  },
];

const SCALES = [
  { value: '0.5', label: '×0,5' },
  { value: '1', label: '×1' },
  { value: '1.5', label: '×1,5' },
  { value: '2', label: '×2' },
  { value: '2.5', label: '×2,5' },
  { value: '3', label: '×3' },
  { value: '3.5', label: '×3,5' },
  { value: '4', label: '×4' },
] as const;

/** Panneau « Télécharger » avec options réelles (UI_SPEC.md §15). */
export function DownloadMenu({
  editor,
  mode,
  title,
  onNotice,
  detailed = false,
  open,
  onOpenChange,
}: {
  editor: EditorApi;
  mode: EditorMode;
  title: string;
  onNotice: (message: string) => void;
  detailed?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [kind, setKind] = useState<DownloadKind>(mode === 'sticker' ? 'sticker-whatsapp' : 'png');
  const [scale, setScale] = useState('1');
  const [quality, setQuality] = useState(90);
  const [transparent, setTransparent] = useState(mode === 'sticker');
  const [compress, setCompress] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const [estimate, setEstimate] = useState<number | null>(null);
  const { width: canvasWidth, height: canvasHeight, ready } = editor.snapshot;
  const { exportImage } = editor;

  const target: Target = useMemo(() => {
    const width = canvasWidth;
    const height = canvasHeight;
    if (kind === 'sticker-whatsapp') {
      return {
        format: 'webp',
        width: 512,
        height: 512,
        transparent: true,
        limit: 100 * 1024,
        extension: 'webp',
        sticker: true,
      };
    }
    if (kind === 'sticker-telegram') {
      const ratio = Math.min(1, 512 / Math.max(width, height));
      return {
        format: 'webp',
        width: Math.max(1, Math.round(width * ratio)),
        height: Math.max(1, Math.round(height * ratio)),
        transparent: true,
        limit: 512 * 1024,
        extension: 'webp',
        sticker: true,
      };
    }
    const requested = Number(scale);
    const factor = Math.min(requested, EDITOR_LIMITS.maxDimension / Math.max(width, height));
    const imageFormat: Target['format'] = kind === 'jpg' ? 'jpeg' : kind;
    return {
      format: imageFormat,
      width: Math.max(1, Math.round(width * factor)),
      height: Math.max(1, Math.round(height * factor)),
      transparent: kind === 'jpg' ? false : transparent,
      limit: null,
      extension: kind === 'jpg' ? 'jpg' : kind,
      sticker: false,
    };
  }, [canvasHeight, canvasWidth, kind, scale, transparent]);

  const useWatermark = watermark && !target.sticker;

  const build = useCallback(async () => {
    let currentQuality = quality / 100;
    let width = target.width;
    let height = target.height;
    let last: { dataUrl: string; bytes: number } | null = null;
    const attempts = compress || target.sticker ? 8 : 1;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      const exported = exportImage({
        format: target.format,
        multiplier: 1,
        width,
        height,
        transparent: target.transparent,
        quality: currentQuality,
      });
      if (!exported) return null;
      let dataUrl = exported;
      if (useWatermark) {
        try {
          dataUrl = await applyWatermark(exported, target.format, currentQuality);
        } catch {
          // Le filigrane reste facultatif si le navigateur refuse le redessin.
        }
      }
      const bytes = estimateDataUrlBytes(dataUrl);
      last = { dataUrl, bytes };
      if (!compress && !target.sticker) return last;
      if (!target.limit || bytes <= target.limit) return last;
      currentQuality = Math.max(0.2, currentQuality - 0.12);
      if (attempt === 3) {
        width = Math.max(1, Math.round(width * 0.8));
        height = Math.max(1, Math.round(height * 0.8));
      }
    }
    return last;
  }, [compress, exportImage, quality, target, useWatermark]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void build()
        .then((result) => {
          if (active) setEstimate(result?.bytes ?? null);
        })
        .catch(() => {
          if (active) setEstimate(null);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [build, ready]);

  async function download() {
    const result = await build().catch(() => null);
    if (!result) {
      onNotice(messages['error.editorLoad']);
      return;
    }
    if (target.limit && result.bytes > target.limit) {
      onNotice(messages['export.targetLimit']);
    }
    downloadDataUrl(result.dataUrl, downloadFileName(title, target.extension));
    setEstimate(result.bytes);
    onNotice(messages['export.downloaded']);
  }

  async function copy() {
    if (typeof navigator.clipboard?.write !== 'function' || typeof ClipboardItem === 'undefined') {
      onNotice(messages['error.unsupported']);
      return;
    }
    const result = await build().catch(() => null);
    if (!result) {
      onNotice(messages['error.editorLoad']);
      return;
    }
    try {
      const blob = await (await fetch(result.dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      onNotice(messages['export.copied']);
    } catch {
      onNotice(messages['error.unsupported']);
    }
  }

  const hint = KINDS.find((item) => item.value === kind)?.hint ?? '';

  return (
    <AdaptiveOverlay
      open={open}
      onOpenChange={onOpenChange}
      contentTestId="download-popover"
      trigger={
        <button
          type="button"
          data-testid="download-button"
          aria-label={messages['export.title']}
          title={messages['export.title']}
          className={
            detailed
              ? 'inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-semibold text-on-brand shadow-e1 hover:bg-primary-hover'
              : 'inline-flex h-9 items-center gap-2 rounded-md px-3 text-base font-medium text-ink hover:bg-surface-hover'
          }
        >
          <Download aria-hidden="true" className="h-4 w-4" />
          <span className={detailed ? 'hidden sm:inline' : 'hidden xl:inline'}>
            {messages['export.title']}
          </span>
        </button>
      }
      title={messages['export.title']}
      align={detailed ? 'center' : 'end'}
      className="w-[min(360px,92vw)] p-4"
    >
      <div className="space-y-4">
        <p className="hidden text-lg font-semibold text-ink md:block">
          {messages['export.title']}
        </p>
        <div className="space-y-2">
          <label htmlFor="export-format-select" className="block text-sm font-medium text-ink">
            {messages['export.fileType']}
          </label>
          <select
            id="export-format-select"
            data-testid="export-format-select"
            aria-label={messages['export.fileType']}
            value={kind}
            onChange={(event) => setKind(event.target.value as DownloadKind)}
            className="h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-focus/30"
          >
            {KINDS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-muted">{hint}</p>

        {target.sticker ? null : (
          <Select
            label={messages['export.size']}
            value={scale}
            onValueChange={setScale}
            options={SCALES.map((item) => ({ ...item }))}
          />
        )}

        {kind === 'png' ? null : (
          <Slider
            label={messages['export.quality']}
            value={quality}
            min={10}
            max={100}
            step={1}
            suffix=" %"
            onValueChange={setQuality}
          />
        )}

        {kind === 'jpg' ? null : (
          <Switch
            label={messages['export.transparent']}
            checked={target.transparent}
            disabled={target.sticker}
            onCheckedChange={setTransparent}
          />
        )}

        <Switch
          label={messages['export.compress']}
          checked={compress || target.sticker}
          disabled={target.sticker}
          onCheckedChange={setCompress}
        />

        {target.sticker ? null : (
          <>
            <Switch
              label={messages['export.watermark']}
              checked={watermark}
              onCheckedChange={setWatermark}
            />
            {watermark ? (
              <p className="text-xs text-muted">{messages['export.watermarkHint']}</p>
            ) : null}
          </>
        )}

        <div className="flex items-center justify-between rounded-md bg-surface-hover px-3 py-2 text-sm">
          <span className="text-muted">{messages['export.estimate']}</span>
          <span className="font-semibold text-ink">
            {estimate === null ? messages['common.loading'] : formatBytes(estimate)}
          </span>
        </div>
        <Field
          label={messages['export.targetSize']}
          name="export-target"
          readOnly
          value={`${target.width} × ${target.height} px`}
        />

        <div className="flex flex-col gap-2">
          <Button data-testid="export-submit" className="h-11" onClick={() => void download()} disabled={!ready}>
            <Check aria-hidden="true" className="h-4 w-4" />
            {messages['export.start']}
          </Button>
          <Button variant="secondary" className="h-11" onClick={() => void copy()}>
            {messages['export.copy']}
          </Button>
        </div>
      </div>
    </AdaptiveOverlay>
  );
}
