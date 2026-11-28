import type { CreationType, ModerationStatus } from '@/types/database';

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
  status: ModerationStatus;
  likesCount: number;
  downloadsCount: number;
  createdAt: string;
};
