import { cacheLife } from 'next/cache';
import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';
import { CONTENT_TEMPLATES } from '@/features/library/content-templates';
import { getSiteUrl } from '@/lib/supabase/config';

type PublishedRow = {
  id: string;
  slug: string;
  type: 'meme' | 'sticker';
  created_at: string;
  updated_at: string | null;
};

type ActiveTemplateRow = {
  slug: string;
  created_at: string;
  updated_at: string | null;
};

/** Lecture publique via la RLS : aucune clé de service et aucun cookie. */
async function publishedCreations(): Promise<PublishedRow[]> {
  'use cache';
  cacheLife('hours');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return [];

  const supabase = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase
    .from('creations')
    .select('id, slug, type, created_at, updated_at')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(1000);

  if (error || !data) return [];
  return data as PublishedRow[];
}

/** Lecture publique via la RLS : aucun cookie ni clé de service. */
async function activeTemplates(): Promise<ActiveTemplateRow[]> {
  'use cache';
  cacheLife('hours');

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return [];

  const supabase = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: categories } = await supabase.from('categories').select('id').eq('is_active', true);
  const ids = (categories ?? []).map((category) => category.id as string);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('templates')
    .select('slug, created_at, updated_at')
    .eq('status', 'active')
    .in('category_id', ids)
    .order('created_at', { ascending: false })
    .limit(1000);

  if (error || !data) return [];
  return data as ActiveTemplateRow[];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/modeles`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/memes`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/stickers`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/explore`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${siteUrl}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${siteUrl}/copyright`, changeFrequency: 'yearly', priority: 0.2 },
  ];

  const templates = await activeTemplates();
  const contentSlugs = new Set(CONTENT_TEMPLATES.map((template) => template.slug));
  const templateRoutes: MetadataRoute.Sitemap = [
    ...CONTENT_TEMPLATES.map((template) => ({
      url: `${siteUrl}/modeles/${template.slug}`,
      lastModified: template.updatedAt ?? template.createdAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...templates
      .filter((template) => !contentSlugs.has(template.slug))
      .map((template) => ({
        url: `${siteUrl}/modeles/${template.slug}`,
        lastModified: template.updated_at ?? template.created_at,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
  ];

  const creations = await publishedCreations();
  const creationRoutes: MetadataRoute.Sitemap = creations.flatMap((creation) => {
    const lastModified = creation.updated_at ?? creation.created_at;
    return [
      {
        url: `${siteUrl}/${creation.type === 'meme' ? 'meme' : 'sticker'}/${creation.slug}`,
        lastModified,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      },
      {
        url: `${siteUrl}/share/${creation.id}`,
        lastModified,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      },
    ];
  });

  return [...staticRoutes, ...templateRoutes, ...creationRoutes];
}
