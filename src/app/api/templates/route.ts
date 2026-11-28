import { NextResponse, type NextRequest } from 'next/server';
import { jsonError, libraryErrorResponse } from '@/features/library/http';
import { listTemplates } from '@/features/library/service';
import { parseTemplateQuery } from '@/features/library/validation';

export async function GET(request: NextRequest) {
  const query = parseTemplateQuery(request.nextUrl.searchParams);
  if (!query.ok) return jsonError(400, query.error);

  try {
    return NextResponse.json({ templates: await listTemplates(query.value) });
  } catch (error) {
    return libraryErrorResponse(error);
  }
}
