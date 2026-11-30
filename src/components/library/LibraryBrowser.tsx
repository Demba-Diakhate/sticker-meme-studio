import { messages } from '@/config/messages.fr.ts';
import { CreationCard } from './CreationCard';
import { EmptyState } from './EmptyState';
import { LibraryFilters } from './LibraryFilters';
import { Pagination } from './Pagination';
import { TemplateCard } from './TemplateCard';
import {
  listCategories,
  listCreations,
  listTemplates,
} from '@/features/library/service';
import type { CategoryItem, CreationItem, CreationPage, TemplateItem } from '@/features/library/types';
import {
  parseCreationQuery,
  parseTemplateQuery,
  type CreationQuery,
  type TemplateQuery,
} from '@/features/library/validation';

export type LibraryMode = 'explore' | 'meme' | 'sticker';

const DEFAULT_QUERY: CreationQuery = {
  type: 'all',
  category: null,
  q: null,
  sort: 'recent',
  page: 1,
  pageSize: 12,
};

const DEFAULT_TEMPLATE_QUERY: TemplateQuery = {
  type: 'all',
  category: null,
  q: null,
  sort: 'recent',
  page: 1,
  pageSize: 36,
};

function emptyPage(): CreationPage {
  return {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_QUERY.pageSize,
    totalPages: 0,
    hasMore: false,
  };
}

export async function LibraryBrowser({
  mode,
  searchParams,
}: {
  mode: LibraryMode;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const normalized =
    mode === 'explore' ? raw : { ...raw, type: mode };
  const parsedQuery = parseCreationQuery(normalized);
  const parsedTemplates = parseTemplateQuery(normalized);
  const query = parsedQuery.ok ? parsedQuery.value : DEFAULT_QUERY;
  const templateQuery = parsedTemplates.ok ? parsedTemplates.value : DEFAULT_TEMPLATE_QUERY;
  const invalidFilters = !parsedQuery.ok || !parsedTemplates.ok;
  const basePath = mode === 'explore' ? '/explore' : `/${mode}s`;
  const fixedType = mode === 'explore' ? null : mode;
  const editorHref = `/editor/${mode === 'explore' ? 'meme' : mode}`;

  let categories: CategoryItem[] = [];
  let templates: TemplateItem[] = [];
  let creations: CreationPage = emptyPage();
  let loadError: string | null = null;

  try {
    const [loadedCategories, loadedTemplates, loadedCreations] = await Promise.all([
      listCategories(templateQuery.type),
      listTemplates({ ...templateQuery, type: query.type }),
      listCreations(query),
    ]);
    categories = loadedCategories;
    templates = loadedTemplates;
    creations = loadedCreations;
  } catch {
    loadError = messages['library.unavailable'];
  }

  const items: CreationItem[] = creations.items;

  return (
    <div className="space-y-10">
      {invalidFilters ? (
        <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {messages['library.invalidFilters']}
        </p>
      ) : null}

      {loadError ? (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {loadError}
        </p>
      ) : null}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-ink">{messages['library.templates']}</h2>
          <p className="mt-1 text-sm text-muted">{messages['library.templatesHint']}</p>
        </div>
        {templates.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <li key={template.id}>
                <TemplateCard template={template} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-6 text-sm text-slate-300">
            {messages['library.noTemplates']}
          </p>
        )}
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-ink">{messages['library.creations']}</h2>
          <p className="mt-1 text-sm text-muted">{messages['library.creationsHint']}</p>
        </div>

        <LibraryFilters
          basePath={basePath}
          query={query}
          categories={categories}
          fixedType={fixedType}
        />

        {items.length > 0 ? (
          <>
            <p className="text-xs text-slate-400">
              {creations.total} résultat{creations.total > 1 ? 's' : ''}
            </p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((creation) => (
                <CreationCard key={creation.id} creation={creation} />
              ))}
            </ul>
            <Pagination basePath={basePath} query={query} totalPages={creations.totalPages} />
          </>
        ) : (
          <EmptyState
            title={messages['library.emptyTitle']}
            description={messages['library.emptyDescription']}
            action={{ href: editorHref, label: messages['library.openEditor'] }}
          />
        )}
      </section>
    </div>
  );
}
