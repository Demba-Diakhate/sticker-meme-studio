import { NextResponse, type NextRequest } from 'next/server';
import { jsonError, libraryErrorResponse } from '@/features/library/http';
import { listCategories } from '@/features/library/service';
import { parseTypeFilter } from '@/features/library/validation';

export async function GET(request: NextRequest) {
  const type = parseTypeFilter(request.nextUrl.searchParams.get('type') ?? undefined);
  if (!type.ok) return jsonError(400, type.error);

  try {
    return NextResponse.json({ categories: await listCategories(type.value) });
  } catch (error) {
    return libraryErrorResponse(error);
  }
}
