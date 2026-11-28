import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/features/auth/admin';
import { errorResponse, jsonError, readJsonBody } from '@/features/creations/http';
import { isUuid } from '@/features/creations/validation';
import { resolveReport } from '@/features/moderation/service';
import { validateResolveReportPayload } from '@/features/moderation/validation';
import { getServerAuth } from '@/features/projects/server-auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de signalement invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    await requireAdminContext(ctx);
    const payload = validateResolveReportPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);
    return NextResponse.json({ report: await resolveReport(ctx, id, payload.value) });
  } catch (error) {
    return errorResponse(error);
  }
}
