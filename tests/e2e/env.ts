import { loadEnvConfig } from '@next/env';

let loaded = false;

/** Charge .env.local côté Node : la clé de service ne quitte jamais le processus de test. */
export function loadE2eEnv(): void {
  if (loaded) return;

  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production');

  const required = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
  ] as const;
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Variables E2E manquantes : ${missing.join(', ')}`);
  }

  loaded = true;
}
