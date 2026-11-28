export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export type CreationTypeFilter = 'all' | 'meme' | 'sticker';
export type CreationSort = 'recent' | 'popular';

export type CreationQuery = {
  type: CreationTypeFilter;
  category: string | null;
  q: string | null;
  sort: CreationSort;
  page: number;
  pageSize: number;
};

export type TemplateQuery = {
  type: CreationTypeFilter;
  category: string | null;
};

export type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 24;
export const MAX_QUERY_LENGTH = 80;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEARCH_PATTERN = /^[\p{L}\p{N}\s'’-]+$/u;

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

function readParam(raw: RawParams, key: string): string | undefined {
  if (raw instanceof URLSearchParams) {
    const value = raw.get(key);
    return value === null ? undefined : value;
  }
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function isCreationTypeFilter(value: string): value is CreationTypeFilter {
  return value === 'all' || value === 'meme' || value === 'sticker';
}

function isCreationSort(value: string): value is CreationSort {
  return value === 'recent' || value === 'popular';
}

export function isSlug(value: string): boolean {
  return value.length > 0 && value.length <= 180 && SLUG_PATTERN.test(value);
}

export function parseTypeFilter(
  raw: string | undefined,
  fallback: CreationTypeFilter = 'all'
): ValidationResult<CreationTypeFilter> {
  if (raw === undefined || raw === '') return { ok: true, value: fallback };
  if (!isCreationTypeFilter(raw)) {
    return fail<CreationTypeFilter>('Type invalide.');
  }
  return { ok: true, value: raw };
}

export function parseCategorySlug(
  raw: string | undefined
): ValidationResult<string | null> {
  if (raw === undefined || raw === '' || raw === 'all') {
    return { ok: true, value: null };
  }
  if (!isSlug(raw) || raw.length > 120) {
    return fail<string | null>('Catégorie invalide.');
  }
  return { ok: true, value: raw };
}

export function parseSearch(raw: string | undefined): ValidationResult<string | null> {
  if (raw === undefined || raw === '') return { ok: true, value: null };
  const value = raw.trim().replace(/\s+/g, ' ');
  if (!value || value.length > MAX_QUERY_LENGTH || !SEARCH_PATTERN.test(value)) {
    return fail<string | null>('Recherche invalide.');
  }
  return { ok: true, value };
}

function parsePositiveInteger(
  raw: string | undefined,
  fallback: number,
  max: number,
  label: string
): ValidationResult<number> {
  if (raw === undefined || raw === '') return { ok: true, value: fallback };
  if (!/^\d+$/.test(raw)) return fail<number>(`${label} invalide.`);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) {
    return fail<number>(`${label} invalide.`);
  }
  return { ok: true, value };
}

export function parseCreationQuery(raw: RawParams): ValidationResult<CreationQuery> {
  const type = parseTypeFilter(readParam(raw, 'type'), 'all');
  if (!type.ok) return fail<CreationQuery>(type.error);

  const category = parseCategorySlug(readParam(raw, 'category'));
  if (!category.ok) return fail<CreationQuery>(category.error);

  const q = parseSearch(readParam(raw, 'q'));
  if (!q.ok) return fail<CreationQuery>(q.error);

  const sortRaw = readParam(raw, 'sort');
  const sort: CreationSort | null =
    sortRaw === undefined || sortRaw === ''
      ? 'recent'
      : isCreationSort(sortRaw)
        ? sortRaw
        : null;
  if (sort === null) return fail<CreationQuery>('Tri invalide.');

  const page = parsePositiveInteger(readParam(raw, 'page'), 1, 10000, 'Page');
  if (!page.ok) return fail<CreationQuery>(page.error);

  const pageSize = parsePositiveInteger(
    readParam(raw, 'pageSize'),
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
    'Taille de page'
  );
  if (!pageSize.ok) return fail<CreationQuery>(pageSize.error);

  return {
    ok: true,
    value: {
      type: type.value,
      category: category.value,
      q: q.value,
      sort,
      page: page.value,
      pageSize: pageSize.value,
    },
  };
}

export function parseTemplateQuery(raw: RawParams): ValidationResult<TemplateQuery> {
  const type = parseTypeFilter(readParam(raw, 'type'), 'all');
  if (!type.ok) return fail<TemplateQuery>(type.error);

  const category = parseCategorySlug(readParam(raw, 'category'));
  if (!category.ok) return fail<TemplateQuery>(category.error);

  return {
    ok: true,
    value: { type: type.value, category: category.value },
  };
}

export function buildLibraryQuery(
  query: Partial<CreationQuery> & { category?: string | null }
): string {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.category) params.set('category', query.category);
  if (query.type && query.type !== 'all') params.set('type', query.type);
  if (query.sort && query.sort !== 'recent') params.set('sort', query.sort);
  if (query.page && query.page > 1) params.set('page', String(query.page));
  if (query.pageSize && query.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set('pageSize', String(query.pageSize));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}
