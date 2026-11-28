import { NextResponse } from 'next/server';
import {
  errorResponse,
  jsonError,
  readJsonBody,
} from '@/features/creations/http';
import { getCreationById } from '@/features/creations/public';
import { deleteCreation, updateCreation } from '@/features/creations/service';
import { isUuid, validateUpdateCreationPayload } from '@/features/creations/validation';
import { getViewerInteractions } from '@/features/interactions/service';
import { getServerAuth } from '@/features/projects/server-auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  try {
    const ctx = await getServerAuth();
    const [creation, viewer] = await Promise.all([
      getCreationById(id),
      getViewerInteractions(ctx, id),
    ]);
    if (!creation) return jsonError(404, 'Création introuvable.');
    return NextResponse.json({ creation, viewer });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const payload = validateUpdateCreationPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);

    return NextResponse.json({ creation: await updateCreation(ctx, id, payload.value) });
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
    await deleteCreation(ctx, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
