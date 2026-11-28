import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/features/auth/admin';
import { errorResponse, jsonError, readJsonBody } from '@/features/creations/http';
import { isUuid } from '@/features/creations/validation';
import { moderateCreation } from '@/features/moderation/service';
import { validateModerateCreationPayload } from '@/features/moderation/validation';
import { getServerAuth } from '@/features/projects/server-auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    await requireAdminContext(ctx);
    const payload = validateModerateCreationPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);
    return NextResponse.json({ creation: await moderateCreation(ctx, id, payload.value) });
  } catch (error) {
    return errorResponse(error);
  }
}
