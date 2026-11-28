/**
 * Lecture centralisée de la configuration Supabase.
 *
 * Les variables `NEXT_PUBLIC_*` sont volontairement publiques : elles identifient
 * le projet et ne donnent aucun accès tant que les politiques RLS sont actives.
 * La clé de service n'est lue que depuis un module `server-only` (voir service-role.ts).
 */

export type SupabasePublicConfig = {
  url: string;
  key: string;
};

export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Les nouveaux projets utilisent "publishable key" ; l'anon key reste acceptée.
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return null;
  }

  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

export function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ??
    'http://localhost:3000'
  ).replace(/\/$/, '');
}
