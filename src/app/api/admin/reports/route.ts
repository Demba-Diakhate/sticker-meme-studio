import { NextResponse } from 'next/server';
import { requireAdminContext } from '@/features/auth/admin';
import { errorResponse, jsonError } from '@/features/creations/http';
import { listAdminReports, listModerationLogs } from '@/features/moderation/service';
import { getServerAuth } from '@/features/projects/server-auth';

export async function GET() {
  const ctx = await getServerAuth();
  if (!ctx) return jsonError(401, 'Authentification requise.');

  try {
    await requireAdminContext(ctx);
    const [reports, logs] = await Promise.all([
      listAdminReports(ctx),
      listModerationLogs(ctx),
    ]);
    return NextResponse.json({ reports, logs });
  } catch (error) {
    return errorResponse(error);
  }
}
