import { getServerAuth } from '@/features/projects/server-auth';
import { errorResponse, jsonError } from '@/features/uploads/http';
import { deletePendingUpload } from '@/features/uploads/service';
import { isUuid } from '@/features/creations/validation';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant d’upload invalide.');

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    await deletePendingUpload(ctx, id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
