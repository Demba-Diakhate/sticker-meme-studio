import { NextResponse } from 'next/server';
import { jsonError, libraryErrorResponse } from '@/features/library/http';
import { getTemplateBySlug } from '@/features/library/service';
import { isSlug } from '@/features/library/validation';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  if (!isSlug(slug)) return jsonError(400, 'Identifiant de modèle invalide.');

  try {
    const template = await getTemplateBySlug(slug);
    if (!template) return jsonError(404, 'Modèle introuvable.');
    return NextResponse.json({ template });
  } catch (error) {
    return libraryErrorResponse(error);
  }
}
