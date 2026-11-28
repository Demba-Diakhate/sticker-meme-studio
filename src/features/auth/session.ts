import 'server-only';

import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import type { CurrentUser } from '@/types/auth';
import type { UserRole } from '@/types/database';

/**
 * Identité vérifiée à partir du JWT (getClaims), jamais du cookie brut.
 * `use cache: private` garde ce résultat dans le navigateur et permet
 * l'accès à `cookies()` avec Cache Components activé.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  'use cache: private';

  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  const rawEmail = data.claims.email;

  return {
    id: data.claims.sub,
    email: typeof rawEmail === 'string' ? rawEmail : null,
  };
}

export async function requireUser(returnTo = '/dashboard'): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  }

  return user;
}

/** Le rôle est lu dans `profiles`, alimenté uniquement par le serveur. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser('/admin');
  const supabase = await createClient();

  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if ((data?.role as UserRole | undefined) !== 'admin') {
    redirect('/dashboard');
  }

  return user;
}
