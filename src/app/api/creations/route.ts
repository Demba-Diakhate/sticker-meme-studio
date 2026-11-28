import { NextResponse, type NextRequest } from 'next/server';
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
