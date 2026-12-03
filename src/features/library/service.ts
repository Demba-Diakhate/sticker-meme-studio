import 'server-only';

import { io } from 'next/cache';
import { validateCanvasDocument } from '@/lib/editor/validation';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';
import type { CreationType } from '@/types/database';
import type { CreationQuery, CreationTypeFilter, TemplateQuery } from './validation';
import type {
  CategoryItem,
  CreationItem,
  CreationPage,
  TemplateItem,
  TemplatePage,
} from './types';

type CategoryRow = Database['public']['Tables']['categories']['Row'];
type TemplateRow = Database['public']['Tables']['templates']['Row'];
type CreationRow = Database['public']['Tables']['creations']['Row'];

const CREATION_FIELDS =
  'id, title, slug, description, type, category_id, image_url, thumbnail_url, file_format, width, height, likes_count, downloads_count, created_at';

async function publicClient() {
  // Cache Components : toute lecture Supabase est exclue du prerender.
  await io();
  return createClient();
}

function mapCategory(row: CategoryRow): CategoryItem {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    type: row.type,
  };
}

function templateDimensions(document: unknown): { width: number | null; height: number | null } {
  if (!document || typeof document !== 'object') return { width: null, height: null };
  const candidate = document as { width?: unknown; height?: unknown };
  return {
    width: typeof candidate.width === 'number' ? candidate.width : null,
    height: typeof candidate.height === 'number' ? candidate.height : null,
  };
}

function mapTemplate(row: TemplateRow, categories: CategoryRow[] = []): TemplateItem {
  const document = validateCanvasDocument(row.project_data);
  const dimensions = templateDimensions(document.ok ? document.value : null);
  const category = categories.find((item) => item.id === row.category_id);
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    type: row.type,
    thumbnailUrl: row.thumbnail_url,
    assetUrl: row.asset_url,
    projectData: document.ok ? document.value : null,
    categoryId: row.category_id,
    categorySlug: category?.slug ?? null,
    categoryName: category?.name ?? null,
    width: dimensions.width,
    height: dimensions.height,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCreation(row: CreationRow): CreationItem {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    type: row.type,
    categoryId: row.category_id,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url,
    fileFormat: row.file_format,
    width: row.width,
    height: row.height,
    likesCount: row.likes_count,
    downloadsCount: row.downloads_count,
    createdAt: row.created_at,
  };
}

function allowedTypes(type: CreationTypeFilter): CreationType[] {
  return type === 'all' ? ['meme', 'sticker'] : [type];
}

async function fetchActiveCategories(): Promise<CategoryRow[]> {
  const supabase = await publicClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, type, is_active')
    .eq('is_active', true)
    .order('name');

  if (error) throw new Error('Catégories indisponibles.');
  return (data ?? []) as CategoryRow[];
}

export async function listCategories(
  type: CreationTypeFilter = 'all'
): Promise<CategoryItem[]> {
  const categories = await fetchActiveCategories();
  const types = new Set(allowedTypes(type));
  return categories
    .filter((row) => row.type === 'both' || types.has(row.type))
    .map(mapCategory);
}

export async function listTemplates(query: TemplateQuery): Promise<TemplateItem[]> {
  const categories = await fetchActiveCategories();
  const activeIds = new Set(categories.map((category) => category.id));
  const requestedSlug = query.category;
  const categoryIds = requestedSlug
    ? new Set(
        categories
          .filter((category) => category.slug === requestedSlug)
          .map((category) => category.id)
      )
    : null;

  if (categoryIds?.size === 0) return [];

  const supabase = await publicClient();
  let builder = supabase
    .from('templates')
    .select('id, category_id, title, slug, description, type, thumbnail_url, asset_url, project_data, status')
    .eq('status', 'active')
    .order('title');

  if (query.type !== 'all') builder = builder.eq('type', query.type);

  const { data, error } = await builder;
  if (error) throw new Error('Modèles indisponibles.');

  return (data ?? [])
    .filter((row) => activeIds.has(row.category_id ?? ''))
    .filter((row) => !categoryIds || categoryIds.has(row.category_id ?? ''))
    .map((row) => mapTemplate(row as TemplateRow, categories));
}

/** Galerie canonique `/modeles` : recherche, tri et pagination réels côté serveur. */
export async function listTemplatePage(query: TemplateQuery): Promise<TemplatePage> {
  const empty: TemplatePage = {
    items: [],
    total: 0,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: 0,
    hasMore: false,
  };

  const categories = await fetchActiveCategories();
  const activeIds = new Set(categories.map((category) => category.id));
  if (activeIds.size === 0) return empty;

  const requestedSlug = query.category;
  const categoryIds = requestedSlug
    ? new Set(
        categories
          .filter((category) => category.slug === requestedSlug)
          .map((category) => category.id)
      )
    : null;
  if (categoryIds?.size === 0) return empty;

  const supabase = await publicClient();
  let builder = supabase
    .from('templates')
    .select(
      'id, category_id, title, slug, description, type, thumbnail_url, asset_url, project_data, status, created_at, updated_at',
      { count: 'exact' }
    )
    .eq('status', 'active')
    .in('category_id', [...activeIds]);

  if (categoryIds) builder = builder.in('category_id', [...categoryIds]);
  if (query.type !== 'all') builder = builder.eq('type', query.type);
  if (query.q) {
    const escaped = query.q.replace(/[%_]/g, ' ');
    builder = builder.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
  }

  builder =
    query.sort === 'alpha'
      ? builder.order('title', { ascending: true })
      : builder.order('created_at', { ascending: false });

  const from = (query.page - 1) * query.pageSize;
  const { data, count, error } = await builder.range(from, from + query.pageSize - 1);
  if (error) throw new Error('Modèles indisponibles.');

  const total = count ?? 0;
  return {
    items: (data ?? []).map((row) => mapTemplate(row as TemplateRow, categories)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(total / query.pageSize),
    hasMore: from + query.pageSize < total,
  };
}

/** Détail `/modeles/[slug]` : seuls les modèles actifs d'une catégorie active sont lisibles. */
export async function getTemplateBySlug(slug: string): Promise<TemplateItem | null> {
  const categories = await fetchActiveCategories();
  const activeIds = categories.map((category) => category.id);
  if (activeIds.length === 0) return null;

  const supabase = await publicClient();
  const { data, error } = await supabase
    .from('templates')
    .select(
      'id, category_id, title, slug, description, type, thumbnail_url, asset_url, project_data, status, created_at, updated_at'
    )
    .eq('slug', slug)
    .eq('status', 'active')
    .in('category_id', activeIds)
    .maybeSingle();

  if (error) throw new Error('Modèle indisponible.');
  if (!data) return null;
  return mapTemplate(data as TemplateRow, categories);
}

export async function listCreations(query: CreationQuery): Promise<CreationPage> {
  const empty: CreationPage = {
    items: [],
    total: 0,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: 0,
    hasMore: false,
  };

  let categoryId: string | null = null;
  if (query.category) {
    const categories = await fetchActiveCategories();
    const match = categories.find((category) => category.slug === query.category);
    if (!match) return empty;
    categoryId = match.id;
  }

  const supabase = await publicClient();
  let builder = supabase
    .from('creations')
    .select(CREATION_FIELDS, { count: 'exact' })
    .eq('status', 'published');

  if (query.type !== 'all') builder = builder.eq('type', query.type);
  if (categoryId) builder = builder.eq('category_id', categoryId);
  if (query.q) {
    const escaped = query.q.replace(/[%_]/g, ' ');
    builder = builder.or(
      `title.ilike.%${escaped}%,description.ilike.%${escaped}%`
    );
  }

  builder =
    query.sort === 'popular'
      ? builder.order('likes_count', { ascending: false }).order('created_at', { ascending: false })
      : builder.order('created_at', { ascending: false });

  const from = (query.page - 1) * query.pageSize;
  const { data, count, error } = await builder.range(from, from + query.pageSize - 1);
  if (error) throw new Error('Créations indisponibles.');

  const total = count ?? 0;
  return {
    items: (data ?? []).map((row) => mapCreation(row as CreationRow)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(total / query.pageSize),
    hasMore: from + query.pageSize < total,
  };
}

export async function getCreationBySlug(
  slug: string,
  type: CreationTypeFilter = 'all'
): Promise<CreationItem | null> {
  const supabase = await publicClient();
  const { data, error } = await supabase
    .from('creations')
    .select(CREATION_FIELDS)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) throw new Error('Création indisponible.');
  if (!data) return null;
  if (type !== 'all' && data.type !== type) return null;
  return mapCreation(data as CreationRow);
}
