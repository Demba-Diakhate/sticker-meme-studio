import { NextResponse, type NextRequest } from 'next/server';
import {
  errorResponse as creationErrorResponse,
  jsonError as creationJsonError,
  readJsonBody,
} from '@/features/creations/http';
import { getServerAuth } from '@/features/projects/server-auth';
import { publishCreation } from '@/features/creations/service';
import { validatePublishCreationPayload } from '@/features/creations/validation';
import { jsonError, libraryErrorResponse } from '@/features/library/http';
import { listCreations } from '@/features/library/service';
import { parseCreationQuery } from '@/features/library/validation';

export async function GET(request: NextRequest) {
  const query = parseCreationQuery(request.nextUrl.searchParams);
  if (!query.ok) return jsonError(400, query.error);

  try {
    const result = await listCreations(query.value);
    return NextResponse.json({
      creations: result.items,
      pagination: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
        hasMore: result.hasMore,
      },
    });
  } catch (error) {
    return libraryErrorResponse(error);
  }
}

/** Publication : l'upload a déjà été validé côté serveur avant cet appel. */
export async function POST(request: Request) {
  const ctx = await getServerAuth();
  if (!ctx) return creationJsonError(401, 'Authentification requise.');

  try {
    const payload = validatePublishCreationPayload(await readJsonBody(request));
    if (!payload.ok) return creationJsonError(400, payload.error);

    const creation = await publishCreation(ctx, payload.value);
    return NextResponse.json({ creation }, { status: 201 });
  } catch (error) {
    return creationErrorResponse(error);
  }
}
