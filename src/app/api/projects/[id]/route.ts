import { NextResponse } from 'next/server';
import { errorResponse, jsonError, readJsonBody } from '@/features/projects/http';
import { getServerAuth } from '@/features/projects/server-auth';
import { deleteProject, getProject, updateProject } from '@/features/projects/service';
import { isUuid, validateUpdateProjectPayload } from '@/features/projects/validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de projet invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    return NextResponse.json({ project: await getProject(ctx, id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de projet invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const payload = validateUpdateProjectPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);

    return NextResponse.json({ project: await updateProject(ctx, id, payload.value) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de projet invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    await deleteProject(ctx, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
