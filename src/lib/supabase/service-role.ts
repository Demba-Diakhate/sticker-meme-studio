import 'server-only';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicConfig } from './config';

/**
 * Client serveur de confiance pour les écritures validées par l'API (uploads,
 * publication, nettoyage). Ce module est `server-only` : aucune clé ne peut
 * atteindre le bundle navigateur.
 */
export function createServiceRoleClient() {
  const config = getSupabasePublicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!config || !serviceKey) {
    throw new Error('Client service_role indisponible : configuration manquante.');
  }

  return createSupabaseClient(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
