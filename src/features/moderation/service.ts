import 'server-only';

import { CreationError } from '@/features/creations/service';
import type { ServerAuthContext } from '@/features/projects/server-auth';
import type {
  Database,
  ModerationStatus,
  ReportReason,
  ReportStatus,
} from '@/types/database';
import type { AdminLogItem, AdminReportItem } from './types';
import type {
  ModerateCreationPayload,
  ReportPayload,
  ResolveReportPayload,
} from './validation';

type ReportRow = Database['public']['Tables']['reports']['Row'];
type CreationRow = Database['public']['Tables']['creations']['Row'];
type ProfileLabel = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'id' | 'display_name' | 'username'
>;
type LogRow = Database['public']['Tables']['moderation_logs']['Row'];

const REPORTS_LIMIT = 100;
const LOGS_LIMIT = 100;

function labelForProfile(row: ProfileLabel | undefined, id: string): string {
  if (!row) return id;
  return row.display_name || row.username || id;
}

async function fetchProfiles(
  ctx: ServerAuthContext,
  ids: string[]
): Promise<Map<string, ProfileLabel>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await ctx.supabase
    .from('profiles')
    .select('id, display_name, username')
    .in('id', ids);
  if (error) throw new CreationError('Lecture des profils impossible.', 500);
  return new Map((data as ProfileLabel[]).map((row) => [row.id, row]));
}

async function fetchCreations(
  ctx: ServerAuthContext,
  ids: string[]
): Promise<Map<string, CreationRow>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await ctx.supabase
    .from('creations')
    .select('id, title, slug, status')
    .in('id', ids);
  if (error) throw new CreationError('Lecture des créations impossible.', 500);
  return new Map((data as CreationRow[]).map((row) => [row.id, row]));
}

/** Liste des signalements et du journal, réservée aux administrateurs (RLS + garde API). */
export async function listAdminReports(ctx: ServerAuthContext): Promise<AdminReportItem[]> {
  const { data, error } = await ctx.supabase
    .from('reports')
    .select('id, reporter_id, creation_id, reason, description, status, created_at, resolved_at')
    .order('created_at', { ascending: false })
    .limit(REPORTS_LIMIT);
  if (error) throw new CreationError('Lecture des signalements impossible.', 500);

  const rows = data as ReportRow[];
  const creations = await fetchCreations(ctx, [...new Set(rows.map((row) => row.creation_id))]);
  const profiles = await fetchProfiles(ctx, [...new Set(rows.map((row) => row.reporter_id))]);

  return rows.flatMap((row) => {
    const creation = creations.get(row.creation_id);
    if (!creation) return [];
    return [
      {
        id: row.id,
        creationId: row.creation_id,
        creationTitle: creation.title,
        creationSlug: creation.slug,
        creationStatus: creation.status,
        reporterLabel: labelForProfile(profiles.get(row.reporter_id), row.reporter_id),
        reason: row.reason,
        description: row.description,
        status: row.status,
        createdAt: row.created_at,
        resolvedAt: row.resolved_at,
      },
    ];
  });
}

export async function listModerationLogs(ctx: ServerAuthContext): Promise<AdminLogItem[]> {
  const { data, error } = await ctx.supabase
    .from('moderation_logs')
    .select('id, admin_id, creation_id, action, reason, created_at')
    .order('created_at', { ascending: false })
    .limit(LOGS_LIMIT);
  if (error) throw new CreationError('Lecture du journal impossible.', 500);

  const rows = data as LogRow[];
  const profiles = await fetchProfiles(ctx, [...new Set(rows.map((row) => row.admin_id))]);

  return rows.map((row) => ({
    id: row.id,
    adminLabel: labelForProfile(profiles.get(row.admin_id), row.admin_id),
    creationId: row.creation_id,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at,
  }));
}

async function requirePublishedCreation(ctx: ServerAuthContext, creationId: string): Promise<void> {
  const { data, error } = await ctx.supabase
    .from('creations')
    .select('id, status')
    .eq('id', creationId)
    .maybeSingle();
  if (error) throw new CreationError('Lecture de la création impossible.', 500);
  if (!data || data.status !== 'published') {
    throw new CreationError('Création introuvable.', 404);
  }
}

/** Signalement par un utilisateur authentifié ; aucun contenu n'est modifié ici. */
export async function createReport(
  ctx: ServerAuthContext,
  payload: ReportPayload
): Promise<{ id: string }> {
  await requirePublishedCreation(ctx, payload.creationId);

  // Aucun .select() ici : la lecture des signalements est réservée aux admins,
  // donc un RETURNING échouerait pour le signaleur (RLS select). L'identifiant
  // est généré par le serveur, comme pour les publications.
  const id = crypto.randomUUID();
  const { error } = await ctx.supabase.from('reports').insert({
    id,
    reporter_id: ctx.userId,
    creation_id: payload.creationId,
    reason: payload.reason as ReportReason,
    description: payload.description,
  });
  if (error) throw new CreationError('Enregistrement du signalement impossible.', 400);
  return { id };
}

/** La décision et son log sont atomiques dans la fonction SECURITY DEFINER. */
export async function resolveReport(
  ctx: ServerAuthContext,
  reportId: string,
  payload: ResolveReportPayload
): Promise<{ id: string; status: ReportStatus }> {
  const { data: report, error: readError } = await ctx.supabase
    .from('reports')
    .select('id, status')
    .eq('id', reportId)
    .maybeSingle();
  if (readError) throw new CreationError('Lecture du signalement impossible.', 500);
  if (!report) throw new CreationError('Signalement introuvable.', 404);
  if (report.status !== 'pending') {
    throw new CreationError('Ce signalement a déjà été traité.', 409);
  }

  const { data, error } = await ctx.supabase.rpc('resolve_report', {
    p_report_id: reportId,
    p_status: payload.status,
    p_note: payload.note,
  });
  if (error) throw new CreationError('Traitement du signalement impossible.', 500);
  if (data !== true) throw new CreationError('Ce signalement a déjà été traité.', 409);

  return { id: reportId, status: payload.status };
}

/** Masquage, retrait ou restauration : toujours via RPC journalisée. */
export async function moderateCreation(
  ctx: ServerAuthContext,
  creationId: string,
  payload: ModerateCreationPayload
): Promise<{ id: string; status: ModerationStatus }> {
  const { data: creation, error: readError } = await ctx.supabase
    .from('creations')
    .select('id, status')
    .eq('id', creationId)
    .maybeSingle();
  if (readError) throw new CreationError('Lecture de la création impossible.', 500);
  if (!creation) throw new CreationError('Création introuvable.', 404);

  const { data, error } = await ctx.supabase.rpc('moderate_creation', {
    p_creation_id: creationId,
    p_action: payload.action,
    p_reason: payload.reason,
  });
  if (error) throw new CreationError('Modération impossible.', 500);
  if (data !== true) throw new CreationError('La création est déjà dans cet état.', 409);

  const status =
    payload.action === 'hide' ? 'hidden' : payload.action === 'remove' ? 'removed' : 'published';
  return { id: creationId, status };
}
