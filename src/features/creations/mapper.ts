import type { Database } from '@/types/database';
import type { CreationItem } from './types';

type CreationRow = Database['public']['Tables']['creations']['Row'];

export const CREATION_FIELDS =
  'id, title, slug, description, type, category_id, image_url, thumbnail_url, file_format, width, height, status, likes_count, downloads_count, created_at';

export function mapCreation(row: CreationRow): CreationItem {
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
    status: row.status,
    likesCount: row.likes_count,
    downloadsCount: row.downloads_count,
    createdAt: row.created_at,
  };
}
