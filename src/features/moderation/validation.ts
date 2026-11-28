import type { ModerationStatus, ReportReason, ReportStatus } from '@/types/database';
import type { ValidationResult } from '@/features/creations/validation';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export const REPORT_DESCRIPTION_MAX = 500;
export const MODERATION_REASON_MAX = 500;
export const REPORT_REASONS: readonly ReportReason[] = [
  'copyright',
  'inappropriate',
  'harassment',
  'spam',
  'other',
];
export const REPORT_DECISIONS: readonly ReportStatus[] = ['resolved', 'dismissed'];

export type ModerationAction = 'hide' | 'remove' | 'restore';
export const MODERATION_ACTIONS: readonly ModerationAction[] = ['hide', 'remove', 'restore'];

export const MODERATION_ACTION_STATUS: Record<ModerationAction, ModerationStatus> = {
  hide: 'hidden',
  remove: 'removed',
  restore: 'published',
};

export type ReportPayload = {
  creationId: string;
  reason: ReportReason;
  description: string | null;
};

export type ResolveReportPayload = {
  status: 'resolved' | 'dismissed';
  note: string | null;
};

export type ModerateCreationPayload = {
  action: ModerationAction;
  reason: string;
};

function fail<T>(error: string): ValidationResult<T> {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateOptionalText(
  raw: unknown,
  max: number,
  label: string
): ValidationResult<string | null> {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string' || raw.length > max || raw.includes('\u0000')) {
    return fail<string | null>(`${label} invalide (${max} caractères maximum).`);
  }
  const trimmed = raw.trim();
  return { ok: true, value: trimmed || null };
}

function rejectUnknownKeys(raw: Record<string, unknown>, allowed: readonly string[]): string | null {
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) return `Champ « ${key} » non autorisé.`;
  }
  return null;
}

export function validateReportPayload(raw: unknown): ValidationResult<ReportPayload> {
  if (!isRecord(raw)) return fail<ReportPayload>('Requête invalide.');
  const unknown = rejectUnknownKeys(raw, ['creationId', 'reason', 'description']);
  if (unknown) return fail<ReportPayload>(unknown);

  if (typeof raw.creationId !== 'string' || !isUuid(raw.creationId)) {
    return fail<ReportPayload>('Identifiant de création invalide.');
  }
  if (typeof raw.reason !== 'string' || !REPORT_REASONS.includes(raw.reason as ReportReason)) {
    return fail<ReportPayload>('Motif de signalement invalide.');
  }
  const description = validateOptionalText(raw.description, REPORT_DESCRIPTION_MAX, 'Description');
  if (!description.ok) return fail<ReportPayload>(description.error);

  return {
    ok: true,
    value: {
      creationId: raw.creationId,
      reason: raw.reason as ReportReason,
      description: description.value,
    },
  };
}

export function validateResolveReportPayload(
  raw: unknown
): ValidationResult<ResolveReportPayload> {
  if (!isRecord(raw)) return fail<ResolveReportPayload>('Requête invalide.');
  const unknown = rejectUnknownKeys(raw, ['status', 'note']);
  if (unknown) return fail<ResolveReportPayload>(unknown);

  if (
    typeof raw.status !== 'string' ||
    !REPORT_DECISIONS.includes(raw.status as ReportStatus)
  ) {
    return fail<ResolveReportPayload>('Décision invalide.');
  }
  const note = validateOptionalText(raw.note, MODERATION_REASON_MAX, 'Note');
  if (!note.ok) return fail<ResolveReportPayload>(note.error);

  return {
    ok: true,
    value: { status: raw.status as 'resolved' | 'dismissed', note: note.value },
  };
}

export function validateModerateCreationPayload(
  raw: unknown
): ValidationResult<ModerateCreationPayload> {
  if (!isRecord(raw)) return fail<ModerateCreationPayload>('Requête invalide.');
  const unknown = rejectUnknownKeys(raw, ['action', 'reason']);
  if (unknown) return fail<ModerateCreationPayload>(unknown);

  if (
    typeof raw.action !== 'string' ||
    !MODERATION_ACTIONS.includes(raw.action as ModerationAction)
  ) {
    return fail<ModerateCreationPayload>('Action de modération invalide.');
  }
  const reason = validateOptionalText(raw.reason, MODERATION_REASON_MAX, 'Raison');
  if (!reason.ok) return fail<ModerateCreationPayload>(reason.error);
  if (!reason.value) return fail<ModerateCreationPayload>('Une raison de modération est obligatoire.');

  return { ok: true, value: { action: raw.action as ModerationAction, reason: reason.value } };
}
