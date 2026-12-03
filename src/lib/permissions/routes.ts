/** Préfixes de routes nécessitant une session authentifiée. */
export const PROTECTED_PREFIXES = [
  '/editor',
  '/editeur',
  '/dashboard',
  '/my-creations',
  '/favorites',
  '/admin',
] as const;

/** Préfixes de routes réservées aux administrateurs. */
export const ADMIN_PREFIXES = ['/admin'] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isAdminPath(pathname: string): boolean {
  return ADMIN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Accepte uniquement une redirection interne. Empêche les URL ouvertes
 * (`//evil.example`) transmises via le paramètre `next`.
 */
export function safeNextPath(value: string | null, fallback = '/dashboard'): string {
  if (!value || value.includes('\\') || /[\u0000-\u001F\u007F]/.test(value)) {
    return fallback;
  }

  try {
    const url = new URL(value, 'https://internal.invalid');
    if (url.origin !== 'https://internal.invalid') {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}` || fallback;
  } catch {
    return fallback;
  }
}
