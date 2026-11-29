import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath } from '@/lib/permissions/routes';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

const OAUTH_NEXT_COOKIE = 'oauth_next';

function redirectTo(url: URL) {
  return NextResponse.redirect(url, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const next = safeNextPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value ?? null);
  cookieStore.delete(OAUTH_NEXT_COOKIE);

  const failure = () => redirectTo(new URL('/login?error=oauth', request.url));

  const code = request.nextUrl.searchParams.get('code');
  const providerError = request.nextUrl.searchParams.get('error');

  if (!isSupabaseConfigured() || providerError || !code) {
    return failure();
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return failure();
  }

  revalidatePath('/', 'layout');
  return redirectTo(new URL(next, request.url));
}
