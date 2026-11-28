import { NextResponse } from 'next/server';
import { errorResponse, jsonError } from '@/features/creations/http';
import { isUuid } from '@/features/creations/validation';
import { setFavorite } from '@/features/interactions/service';
import { getServerAuth } from '@/features/projects/server-auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    return NextResponse.json(await setFavorite(ctx, id, true));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    return NextResponse.json(await setFavorite(ctx, id, false));
  } catch (error) {
    return errorResponse(error);
  }
}
