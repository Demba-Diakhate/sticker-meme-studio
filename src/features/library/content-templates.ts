import rawTemplates from '../../../content/templates.json';
import type { CreationTypeFilter, TemplateSort } from './validation';
import type { CategoryItem, TemplateItem } from './types';

/**
 * Catalogue statique de modèles (content/templates.json + public/templates/).
 * Les visuels sont des créations originales CC0 documentées dans
 * content/LICENSES.md ; la validation est exécutée par `npm run build`
 * (scripts/validate-content-templates.mjs). Ce module est volontairement
 * synchrone et sans accès réseau : pages publiques rendues en HTML initial.
 */
type RawContentTemplate = {
  slug: string;
  title: string;
  description: string;
  type: 'meme' | 'sticker';
  categorySlug: string;
  categoryName: string;
  width: number;
  height: number;
  image: string;
  license: string;
  licenseUrl: string;
  createdAt: string;
};

const RAW_TEMPLATES = rawTemplates as RawContentTemplate[];

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');
}

/** Document Fabric appliquant le visuel du modèle à pleine page. */
function contentProjectData(template: RawContentTemplate): unknown {
  return {
    version: 1,
    mode: template.type,
    width: template.width,
    height: template.height,
    background: template.type === 'sticker' ? null : '#ffffff',
    objects: [
      {
        // Type sérialisé réel de Fabric 7 (le désérialiseur n’enregistre plus « FabricImage »).
        type: 'Image',
        src: `/templates/${template.image}`,
        left: 0,
        top: 0,
        width: template.width,
        height: template.height,
        scaleX: 1,
        scaleY: 1,
        originX: 'left',
        originY: 'top',
        angle: 0,
        opacity: 1,
        crossOrigin: 'anonymous',
      },
    ],
  };
}

function toTemplateItem(template: RawContentTemplate): TemplateItem {
  const imageUrl = `/templates/${template.image}`;
  return {
    id: template.slug,
    title: template.title,
    slug: template.slug,
    description: template.description,
    type: template.type,
    thumbnailUrl: imageUrl,
    assetUrl: imageUrl,
    projectData: contentProjectData(template),
    categoryId: null,
    categorySlug: template.categorySlug,
    categoryName: template.categoryName,
    width: template.width,
    height: template.height,
    createdAt: template.createdAt,
    updatedAt: template.createdAt,
  };
}

export const CONTENT_TEMPLATES: readonly TemplateItem[] = RAW_TEMPLATES.map(toTemplateItem);

export const CONTENT_CATEGORIES: readonly CategoryItem[] = (() => {
  const bySlug = new Map<string, CategoryItem>();
  for (const template of RAW_TEMPLATES) {
    if (!bySlug.has(template.categorySlug)) {
      bySlug.set(template.categorySlug, {
        id: template.categorySlug,
        name: template.categoryName,
        slug: template.categorySlug,
        description: null,
        type: 'both',
      });
    }
  }
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
})();

export function hasContentTemplate(slug: string): boolean {
  return RAW_TEMPLATES.some((template) => template.slug === slug);
}

export function getContentTemplateBySlug(slug: string): TemplateItem | null {
  const template = RAW_TEMPLATES.find((item) => item.slug === slug);
  return template ? toTemplateItem(template) : null;
}

export type ContentTemplateFilter = {
  type: CreationTypeFilter;
  category: string | null;
  q: string | null;
  sort: TemplateSort;
};

/** Liste statique filtrée/triée, sans aucun appel réseau. */
export function listContentTemplates(filter: ContentTemplateFilter): TemplateItem[] {
  const needle = filter.q ? stripAccents(filter.q.trim()) : '';
  const items = CONTENT_TEMPLATES.filter((template) => {
    if (filter.type !== 'all' && template.type !== filter.type) return false;
    if (filter.category && template.categorySlug !== filter.category) return false;
    if (needle) {
      const haystack = stripAccents(
        `${template.title} ${template.description ?? ''} ${template.categoryName ?? ''}`,
      );
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
  return [...items].sort((a, b) =>
    filter.sort === 'alpha'
      ? a.title.localeCompare(b.title, 'fr')
      : b.createdAt.localeCompare(a.createdAt),
  );
}
