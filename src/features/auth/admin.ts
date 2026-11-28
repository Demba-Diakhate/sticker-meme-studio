import 'server-only';

import { CreationError } from '@/features/creations/service';
import {
  getServerAuth,
  type ServerAuthContext,
} from '@/features/projects/server-auth';

/**
 * Contrôle admin pour les Route Handlers : contrairement à requireAdmin(),
 * cette fonction ne redirige pas et renvoie un JSON 403 explicite.
 * La source de vérité reste public.is_admin() (profiles.role).
 */
export async function requireAdminContext(ctx: ServerAuthContext): Promise<void> {
  const { data, error } = await ctx.supabase.rpc('is_admin');
  if (error) throw new CreationError('Vérification des droits impossible.', 500);
  if (data !== true) throw new CreationError('Accès réservé aux administrateurs.', 403);
}

/** Retourne null pour un anonyme ou un utilisateur non admin. */
export async function getAdminContext(): Promise<ServerAuthContext | null> {
  const ctx = await getServerAuth();
  if (!ctx) return null;
  const { data, error } = await ctx.supabase.rpc('is_admin');
  if (error || data !== true) return null;
  return ctx;
}
