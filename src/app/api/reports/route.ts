import { NextResponse } from 'next/server';
import { errorResponse, jsonError, readJsonBody } from '@/features/creations/http';
import { createReport } from '@/features/moderation/service';
import { validateReportPayload } from '@/features/moderation/validation';
import { getServerAuth } from '@/features/projects/server-auth';

export async function POST(request: Request) {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const payload = validateReportPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);
    return NextResponse.json({ report: await createReport(ctx, payload.value) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
