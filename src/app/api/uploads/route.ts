import { NextResponse } from 'next/server';
import { getServerAuth } from '@/features/projects/server-auth';
import { errorResponse, jsonError } from '@/features/uploads/http';
import { createUpload, UploadError } from '@/features/uploads/service';
import { PUBLIC_IMAGE_LIMITS } from '@/lib/image/validation';

export async function POST(request: Request) {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    const form = await request.formData();
    const file = form.get('file');
    const type = form.get('type');

    if (!(file instanceof File)) {
      return jsonError(400, 'Fichier image manquant.');
    }
    if (type !== 'meme' && type !== 'sticker') {
      return jsonError(400, 'Type de création invalide.');
    }
    if (file.size === 0 || file.size > PUBLIC_IMAGE_LIMITS.maxBytes) {
      throw new UploadError('Image trop volumineuse ou vide (5 Mo maximum).');
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const upload = await createUpload(ctx, bytes, type);
    return NextResponse.json({ upload }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
