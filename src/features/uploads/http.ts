import 'server-only';

import { NextResponse } from 'next/server';
import { ImageProcessingError } from '@/lib/image/service';
import { UploadError } from './service';

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof UploadError || error instanceof ImageProcessingError) {
    return jsonError(error.status, error.message);
  }
  return jsonError(500, 'Erreur serveur.');
}
