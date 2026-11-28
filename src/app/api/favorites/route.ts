import { NextResponse } from 'next/server';
import { errorResponse, jsonError } from '@/features/creations/http';
import { listFavoriteCreations } from '@/features/interactions/service';
import { getServerAuth } from '@/features/projects/server-auth';

export async function GET() {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    return NextResponse.json({ items: await listFavoriteCreations(ctx) });
  } catch (error) {
    return errorResponse(error);
  }
}
