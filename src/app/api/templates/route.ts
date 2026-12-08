import { NextResponse, type NextRequest } from 'next/server';
import { listContentTemplates } from '@/features/library/content-templates';
import { jsonError, libraryErrorResponse } from '@/features/library/http';
import { listTemplates } from '@/features/library/service';
import { parseTemplateQuery } from '@/features/library/validation';

export async function GET(request: NextRequest) {
  const query = parseTemplateQuery(request.nextUrl.searchParams);
  if (!query.ok) return jsonError(400, query.error);

  // Catalogue statique CC0 (content/templates.json) servi en priorité,
  // sans dépendre de la base ; repli sur les modèles administrés en base.
  const contentTemplates = listContentTemplates({
    type: query.value.type,
    category: query.value.category,
    q: query.value.q,
    sort: query.value.sort,
  });
  if (contentTemplates.length > 0) {
    return NextResponse.json({ templates: contentTemplates });
  }

  try {
    return NextResponse.json({ templates: await listTemplates(query.value) });
  } catch (error) {
    return libraryErrorResponse(error);
  }
}
