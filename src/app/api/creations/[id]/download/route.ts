import {
  errorResponse,
  jsonError,
} from '@/features/creations/http';
import {
  downloadCreationFile,
  getDownloadTarget,
  recordDownload,
} from '@/features/creations/service';
import { isUuid, validateIdempotencyKey } from '@/features/creations/validation';

type RouteContext = { params: Promise<{ id: string }> };

function safeExtension(mimeType: string): string | null {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  return null;
}

/**
 * Téléchargement anonyme : la clé d'idempotence évite de compter deux fois le
 * même clic, tandis que le trigger serveur reste l'unique source du compteur.
 */
export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, 'Identifiant de création invalide.');

  const key = validateIdempotencyKey(request.headers.get('Idempotency-Key'));
  if (!key.ok) return jsonError(400, key.error);

  try {
    const target = await getDownloadTarget(id);
    if (!target) return jsonError(404, 'Création introuvable ou non publiée.');

    const file = await downloadCreationFile(target.storagePath);
    const counted = await recordDownload(key.value, id);
    const extension = safeExtension(target.mimeType);
    if (!extension) return jsonError(500, 'Format de fichier non pris en charge.');

    const body = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
    return new Response(body, {
      headers: {
        'Content-Type': target.mimeType,
        'Content-Disposition': `attachment; filename="${target.slug}.${extension}"`,
        'Cache-Control': 'no-store',
        'X-Download-Counted': counted ? '1' : '0',
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
