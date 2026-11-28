import 'server-only';

import { NextResponse } from 'next/server';
import { UploadError } from '@/features/uploads/service';
import { CreationError } from './service';

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new CreationError('Corps JSON illisible.', 400);
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof CreationError || error instanceof UploadError) {
    return jsonError(error.status, error.message);
  }
  return jsonError(500, 'Erreur serveur.');
}
