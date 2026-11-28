import 'server-only';

import { CreationError } from '@/features/creations/service';
import { CREATION_FIELDS, mapCreation } from '@/features/creations/mapper';
import type { CreationItem } from '@/features/creations/types';
import type { ServerAuthContext } from '@/features/projects/server-auth';
import type { Database } from '@/types/database';
import type { ViewerInteractions } from './types';

type CreationRow = Database['public']['Tables']['creations']['Row'];

export type LikeState = { liked: boolean; likesCount: number };
export type FavoriteState = { favorited: boolean };

const FAVORITES_LIMIT = 100;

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

export async function getLikeState(
  ctx: ServerAuthContext,
  creationId: string
): Promise<LikeState> {
  const [like, creation] = await Promise.all([
    ctx.supabase
      .from('likes')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('creation_id', creationId)
      .maybeSingle(),
    ctx.supabase
      .from('creations')
      .select('likes_count')
      .eq('id', creationId)
      .maybeSingle(),
  ]);

  if (like.error || creation.error) {
    throw new CreationError('Lecture de l’état du like impossible.', 500);
  }
  if (!creation.data) throw new CreationError('Création introuvable.', 404);

  return { liked: Boolean(like.data), likesCount: creation.data.likes_count };
}

export async function setLike(
  ctx: ServerAuthContext,
  creationId: string,
  liked: boolean
): Promise<LikeState> {
  await requirePublishedCreation(ctx, creationId);

  if (liked) {
    // Le unique(user_id, creation_id) garantit un seul like même si la requête
    // est rejouée : un doublon n'est pas une erreur fonctionnelle.
    const { error } = await ctx.supabase
      .from('likes')
      .insert({ user_id: ctx.userId, creation_id: creationId });
    if (error && error.code !== '23505') {
      throw new CreationError('Enregistrement du like impossible.', 400);
    }
  } else {
    const { error } = await ctx.supabase
      .from('likes')
      .delete()
      .eq('user_id', ctx.userId)
      .eq('creation_id', creationId);
    if (error) throw new CreationError('Retrait du like impossible.', 500);
  }

  return getLikeState(ctx, creationId);
}

export async function getFavoriteState(
  ctx: ServerAuthContext,
  creationId: string
): Promise<FavoriteState> {
  const { data, error } = await ctx.supabase
    .from('favorites')
    .select('id')
    .eq('user_id', ctx.userId)
    .eq('creation_id', creationId)
    .maybeSingle();
  if (error) throw new CreationError('Lecture du favori impossible.', 500);
  return { favorited: Boolean(data) };
}

export async function setFavorite(
  ctx: ServerAuthContext,
  creationId: string,
  favorited: boolean
): Promise<FavoriteState> {
  await requirePublishedCreation(ctx, creationId);

  if (favorited) {
    const { error } = await ctx.supabase
      .from('favorites')
      .insert({ user_id: ctx.userId, creation_id: creationId });
    if (error && error.code !== '23505') {
      throw new CreationError('Enregistrement du favori impossible.', 400);
    }
  } else {
    const { error } = await ctx.supabase
      .from('favorites')
      .delete()
      .eq('user_id', ctx.userId)
      .eq('creation_id', creationId);
    if (error) throw new CreationError('Retrait du favori impossible.', 500);
  }

  return getFavoriteState(ctx, creationId);
}

/** Liste les favoris du seul utilisateur authentifié (RLS propriétaire). */
export async function listFavoriteCreations(ctx: ServerAuthContext): Promise<CreationItem[]> {
  const { data: rows, error } = await ctx.supabase
    .from('favorites')
    .select('creation_id')
    .eq('user_id', ctx.userId)
    .order('created_at', { ascending: false })
    .limit(FAVORITES_LIMIT);
  if (error) throw new CreationError('Lecture des favoris impossible.', 500);

  const ids = [...new Set(rows.map((row) => row.creation_id))];
  if (ids.length === 0) return [];

  const { data: creations, error: creationsError } = await ctx.supabase
    .from('creations')
    .select(CREATION_FIELDS)
    .in('id', ids);
  if (creationsError) throw new CreationError('Lecture des créations favorites impossible.', 500);

  const byId = new Map((creations as CreationRow[]).map((row) => [row.id, mapCreation(row)]));
  return ids.map((id) => byId.get(id)).filter((item): item is CreationItem => Boolean(item));
}

/** État d'un visiteur : false pour un anonyme, sans lecture Supabase inutile. */
export async function getViewerInteractions(
  ctx: ServerAuthContext | null,
  creationId: string
): Promise<ViewerInteractions> {
  if (!ctx) return { liked: false, favorited: false };

  const [like, favorite] = await Promise.all([
    ctx.supabase
      .from('likes')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('creation_id', creationId)
      .maybeSingle(),
    ctx.supabase
      .from('favorites')
      .select('id')
      .eq('user_id', ctx.userId)
      .eq('creation_id', creationId)
      .maybeSingle(),
  ]);

  if (like.error || favorite.error) {
    throw new CreationError('Lecture des interactions impossibles.', 500);
  }
  return { liked: Boolean(like.data), favorited: Boolean(favorite.data) };
}
