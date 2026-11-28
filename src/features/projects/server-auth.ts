import 'server-only';

import { createClient } from '@/lib/supabase/server';

export type ServerAuthContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
};

/**
 * Identité vérifiée par le JWT dans les Route Handlers et les Server Components
 * qui lisent les projets. Contrairement à getCurrentUser(), ceci n'est pas mis
 * en cache et renvoie null au lieu de rediriger : les routes API répondent 401.
 */
export async function getServerAuth(): Promise<ServerAuthContext | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) return null;

  return { supabase, userId: data.claims.sub };
}
