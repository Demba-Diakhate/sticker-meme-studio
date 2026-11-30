import type { CategoryType, CreationType } from '@/types/database';

export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: CategoryType;
};

export type TemplateItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  type: CreationType;
  thumbnailUrl: string | null;
  assetUrl: string | null;
  /** Document Fabric validé, quand le modèle est directement applicable. */
  projectData: unknown | null;
};

export type CreationItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  type: CreationType;
  categoryId: string | null;
  imageUrl: string;
  thumbnailUrl: string | null;
  fileFormat: string;
  width: number;
  height: number;
  likesCount: number;
  downloadsCount: number;
  createdAt: string;
};

export type CreationPage = {
  items: CreationItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
};
