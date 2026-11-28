import { NextResponse } from 'next/server';
import { errorResponse, jsonError, readJsonBody } from '@/features/projects/http';
import { getServerAuth } from '@/features/projects/server-auth';
import { createProject, listProjects } from '@/features/projects/service';
import { validateCreateProjectPayload } from '@/features/projects/validation';

export async function GET() {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    return NextResponse.json({ projects: await listProjects(ctx) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const payload = validateCreateProjectPayload(await readJsonBody(request));
    if (!payload.ok) return jsonError(400, payload.error);

    const project = await createProject(ctx, payload.value);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
