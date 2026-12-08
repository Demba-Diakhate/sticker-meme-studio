'use client';

import { useEffect, useMemo, useState } from 'react';
import { messages } from '@/config/messages.fr.ts';
import type { EditorApi } from '@/hooks/use-editor';
import { useDebouncedValue } from '@/hooks/use-debounced-value.ts';
import type { TemplateItem } from '@/features/library/types.ts';
import type { EditorMode } from '@/types/editor';
import { PanelEmpty, PanelError, PanelSearch } from './PanelParts';

type TemplatesPanelProps = {
  editor: EditorApi;
  mode: EditorMode;
  onNotice: (message: string) => void;
};

export function TemplatesPanel({ editor, mode, onNotice }: TemplatesPanelProps) {
  const [items, setItems] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<'all' | EditorMode>(mode);
  const [attempt, setAttempt] = useState(0);
  const debouncedQuery = useDebouncedValue(query);

  useEffect(() => {
    let active = true;
    fetch(`/api/templates?type=${type}`, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('templates');
        return response.json() as Promise<{ templates: TemplateItem[] }>;
      })
      .then((payload) => {
        if (active) setItems(payload.templates);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [type, attempt]);

  const filtered = useMemo(() => {
    const needle = debouncedQuery.trim().toLocaleLowerCase('fr');
    if (!needle) return items;
    return items.filter((item) =>
      `${item.title} ${item.description ?? ''}`.toLocaleLowerCase('fr').includes(needle)
    );
  }, [debouncedQuery, items]);

  async function apply(template: TemplateItem) {
    const document = template.projectData;
    if (document && typeof document === 'object') {
      const width = (document as { width?: unknown }).width;
      const changed =
        typeof width === 'number' &&
        width !== editor.snapshot.width &&
        editor.snapshot.ready;
      await editor.loadDocument(document);
      onNotice(changed ? `${messages['template.customize']} — ${messages['resize.done']}` : messages['template.customize']);
      return;
    }
    if (template.assetUrl) {
      await editor.addImageFromUrl(template.assetUrl);
      onNotice(messages['template.customize']);
      return;
    }
    onNotice(messages['error.templateLoad']);
  }

  return (
    <div className="space-y-3">
      <PanelSearch
        label={messages['search.templates']}
        value={query}
        onChange={setQuery}
      />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={messages['panel.sections']}>
        {([
          ['all', messages['common.showAll']],
          ['meme', messages['filter.memes']],
          ['sticker', messages['filter.stickers']],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => {
              setLoading(true);
              setError(false);
              setType(value);
            }}
            className="inline-flex min-h-11 items-center rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted hover:bg-surface-hover aria-pressed:border-brand-500 aria-pressed:bg-primary-tint aria-pressed:text-brand-700"
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <PanelError
          onRetry={() => {
            setLoading(true);
            setError(false);
            setAttempt((value) => value + 1);
          }}
        />
      ) : null}
      {!error && loading ? (
        <div className="grid grid-cols-2 gap-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-lg bg-surface-hover" />
          ))}
        </div>
      ) : null}
      {!error && !loading && filtered.length === 0 ? (
        <PanelEmpty query={debouncedQuery} />
      ) : null}
      {!error && !loading && filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          {filtered.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => void apply(template)}
              className="overflow-hidden rounded-lg border border-line bg-surface text-left hover:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <span className="block aspect-square w-full overflow-hidden bg-surface-hover">
                {template.thumbnailUrl ? (
                  // Vignettes publiques Storage : next/image exigerait une liste d'hôtes figée.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={template.thumbnailUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </span>
              <span className="block truncate px-2 py-2 text-sm font-medium text-ink">
                {template.title}
              </span>
            </button>
          ))}
        </div>
      ) : null}
      {items.length === 0 && !loading && !error ? (
        <p className="text-xs text-muted">{messages['empty.pickTemplate']}</p>
      ) : null}
    </div>
  );
}
