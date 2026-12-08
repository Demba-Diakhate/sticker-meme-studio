import Link from 'next/link';
import { EmptyState } from './EmptyState';
import { TemplateCard } from './TemplateCard';
import { message, messages } from '@/config/messages.fr.ts';
import {
  CONTENT_CATEGORIES,
  listContentTemplates,
} from '@/features/library/content-templates';
import type { CategoryItem, TemplatePage } from '@/features/library/types';
import {
  buildTemplateQuery,
  parseTemplateQuery,
  type CreationTypeFilter,
  type TemplateSort,
} from '@/features/library/validation';
import { cn } from '@/lib/utils/cn';

function categoryLink(
  category: string | null,
  query: { q: string | null; type: CreationTypeFilter; sort: TemplateSort },
  label: string,
  active: boolean
) {
  return (
    <Link
      href={`/modeles${buildTemplateQuery({ ...query, category })}`}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium',
        active
          ? 'border-primary bg-primary text-on-brand'
          : 'border-line bg-surface text-ink hover:bg-surface-hover'
      )}
    >
      {label}
    </Link>
  );
}

export async function TemplateGallery({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const normalized = await searchParams;
  const parsed = parseTemplateQuery(normalized);
  const query = parsed.ok
    ? parsed.value
    : {
        type: 'all' as const,
        category: null,
        q: null,
        sort: 'recent' as const,
        page: 1,
        pageSize: 36,
      };

  // Catalogue statique (content/templates.json) : cartes rendues côté
  // serveur dans le HTML initial, recherche/filtres/tri/pagination sur la
  // même liste, sans appel réseau ni chargement côté navigateur.
  const categories: CategoryItem[] = [...CONTENT_CATEGORIES];
  const filtered = listContentTemplates({
    type: query.type,
    category: query.category,
    q: query.q,
    sort: query.sort,
  });
  const total = filtered.length;
  const from = (query.page - 1) * query.pageSize;
  const page: TemplatePage = {
    items: filtered.slice(from, from + query.pageSize),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(total / query.pageSize),
    hasMore: from + query.pageSize < total,
  };
  const loadError = false;

  const current = {
    q: query.q,
    type: query.type,
    sort: query.sort,
  };

  return (
    <div className="space-y-8">
      <form action="/modeles" method="get" className="space-y-3">
        <input type="hidden" name="type" value={query.type} />
        {query.category ? <input type="hidden" name="category" value={query.category} /> : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-12 w-full max-w-[640px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4">
            <label htmlFor="gallery-search" className="sr-only">
              {messages['gallery.search']}
            </label>
            <input
              id="gallery-search"
              name="q"
              type="search"
              defaultValue={query.q ?? ''}
              placeholder={messages['gallery.search']}
              className="h-11 min-w-0 flex-1 bg-transparent text-md text-ink outline-none placeholder:text-muted"
            />
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <label htmlFor="gallery-sort" className="text-sm text-muted">
              {messages['gallery.sort.label']}
            </label>
            <select
              id="gallery-sort"
              name="sort"
              defaultValue={query.sort}
              className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-ink"
            >
              <option value="recent">{messages['gallery.sort.recent']}</option>
              <option value="alpha">{messages['gallery.sort.alpha']}</option>
            </select>
            <button
              type="submit"
              className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-on-brand hover:bg-primary-hover"
            >
              {messages['home.search.button']}
            </button>
          </div>
        </div>
      </form>

      <nav
        aria-label={messages['gallery.suggestions']}
        className="sticky top-[var(--site-header-h)] z-[var(--z-panel)] -mx-4 flex gap-2 overflow-x-auto border-b border-transparent bg-surface px-4 py-3 sm:mx-0 sm:rounded-lg sm:px-0"
      >
        {categoryLink(null, current, messages['gallery.all'], query.category === null)}
        {categories.map((category) =>
          categoryLink(
            category.slug,
            current,
            category.name,
            query.category === category.slug
          )
        )}
      </nav>

      {!parsed.ok ? (
        <p role="alert" className="text-sm text-warning">
          {messages['library.invalidFilters']}
        </p>
      ) : null}
      {loadError ? (
        <p role="alert" className="text-sm text-danger">
          {messages['library.unavailable']}
        </p>
      ) : null}

      <p className="text-sm text-muted">
        {message('gallery.results', { count: page.total })}
      </p>

      {page.items.length > 0 ? (
        <ul className="grid grid-cols-2 items-start gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4 wide:grid-cols-5">
          {page.items.map((template) => (
            <li key={template.id} className="min-w-0">
              <TemplateCard template={template} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-6">
          <EmptyState
            title={
              query.q
                ? message('gallery.empty', { query: query.q })
                : messages['gallery.emptyNoQuery']
            }
            description={messages['gallery.subtitle']}
          />
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted">{messages['gallery.suggestions']}</p>
            <div className="flex flex-wrap gap-2">
              {categories.slice(0, 6).map((category) =>
                categoryLink(
                  category.slug,
                  current,
                  category.name,
                  query.category === category.slug
                )
              )}
            </div>
          </div>
        </div>
      )}

      {page.totalPages > 1 ? (
        <nav
          aria-label="Pagination des modèles"
          className="flex flex-wrap items-center justify-center gap-3"
        >
          {query.page > 1 ? (
            <Link
              href={`/modeles${buildTemplateQuery({ ...query, page: query.page - 1 })}`}
              className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              {messages['gallery.previous']}
            </Link>
          ) : null}
          <span className="text-sm text-muted">
            {message('gallery.page', { page: query.page, total: page.totalPages })}
          </span>
          {page.hasMore ? (
            <Link
              href={`/modeles${buildTemplateQuery({ ...query, page: query.page + 1 })}`}
              className="inline-flex min-h-11 items-center rounded-md border border-primary px-4 text-sm font-medium text-primary hover:bg-primary-tint"
            >
              {messages['gallery.more']}
            </Link>
          ) : null}
          {!page.hasMore && query.page < page.totalPages ? (
            <Link
              href={`/modeles${buildTemplateQuery({ ...query, page: query.page + 1 })}`}
              className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              {messages['gallery.next']}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
