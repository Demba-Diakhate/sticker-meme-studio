import type { EditorDocument, EditorMode } from '@/types/editor';

export type ProjectSummary = {
  id: string;
  title: string;
  type: EditorMode;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
};

export type ProjectDetail = ProjectSummary & {
  canvasData: EditorDocument;
};
