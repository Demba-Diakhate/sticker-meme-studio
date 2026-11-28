import { createBrowserClient } from '@supabase/ssr';
import { getSupabasePublicConfig } from './config';

/**
 * Client navigateur. `createBrowserClient` applique déjà un motif singleton.
 * À utiliser uniquement dans des composants client.
 */
export function createClient() {
  const config = getSupabasePublicConfig();

  if (!config) {
    throw new Error(
      'Supabase n’est pas configuré. Renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }

  return createBrowserClient(config.url, config.key);
}
