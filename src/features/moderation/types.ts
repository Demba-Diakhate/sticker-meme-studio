import type { ModerationStatus, ReportReason, ReportStatus } from '@/types/database';

export type AdminReportItem = {
  id: string;
  creationId: string;
  creationTitle: string;
  creationSlug: string;
  creationStatus: ModerationStatus;
  reporterLabel: string;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
  resolvedAt: string | null;
};

export type AdminLogItem = {
  id: string;
  adminLabel: string;
  creationId: string;
  action: string;
  reason: string | null;
  createdAt: string;
};
