import { NextResponse } from 'next/server';
import { errorResponse, jsonError } from '@/features/projects/http';
import { getServerAuth } from '@/features/projects/server-auth';
import { createAssetUrl } from '@/features/projects/service';
import { isAssetFilename, isUuid, THUMBNAIL_FILENAME } from '@/features/projects/validation';

type RouteContext = { params: Promise<{ projectId: string; filename: string }> };

/** Sert une ressource privée uniquement au propriétaire du projet. */
export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  const { projectId, filename } = await params;

  if (!isUuid(projectId)) return jsonError(400, 'Identifiant de projet invalide.');
  if (filename !== THUMBNAIL_FILENAME && !isAssetFilename(filename)) {
    return jsonError(400, 'Nom de ressource invalide.');
  }

  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const signedUrl = await createAssetUrl(ctx, projectId, filename);
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
