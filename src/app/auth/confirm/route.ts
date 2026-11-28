import type { EmailOtpType } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { safeNextPath } from '@/lib/permissions/routes';

const ALLOWED_TYPES = new Set([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get('token_hash');
  const rawType = request.nextUrl.searchParams.get('type');
  const next = safeNextPath(request.nextUrl.searchParams.get('next'));

  const failure = () =>
    NextResponse.redirect(new URL('/login?error=confirmation', request.url));

  if (!isSupabaseConfigured() || !tokenHash || !rawType || !ALLOWED_TYPES.has(rawType)) {
    return failure();
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: rawType as EmailOtpType,
  });

  if (error) {
    return failure();
  }

  revalidatePath('/', 'layout');
  return NextResponse.redirect(new URL(next, request.url));
}
