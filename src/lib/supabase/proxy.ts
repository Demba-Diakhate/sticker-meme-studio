import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isProtectedPath } from '@/lib/permissions/routes';
import { getSupabasePublicConfig } from './config';

/**
 * Rafraîchit la session Supabase avant le rendu et applique une garde
 * « optimiste » sur les routes protégées.
 *
 * Cette garde n'est PAS le mécanisme de sécurité final : chaque Server Action,
 * Route Handler et page protégée revérifie l'identité côté serveur.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const config = getSupabasePublicConfig();

  if (!config) {
    // Sans configuration, les pages publiques restent accessibles ; les pages
    // protégées redirigent via leur propre vérification serveur.
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        // Recréer la réponse après avoir modifié les cookies de requête.
        response = NextResponse.next({ request });

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }

        // Empêche un CDN de mettre en cache une réponse contenant un cookie de session.
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  /** Redirection conservant les cookies et en-têtes éventuellement rafraîchis. */
  function redirectWithSession(destination: string): NextResponse {
    const redirectResponse = NextResponse.redirect(new URL(destination, request.url));

    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    }
    for (const [key, value] of Object.entries({
      'cache-control': response.headers.get('cache-control'),
      expires: response.headers.get('expires'),
      pragma: response.headers.get('pragma'),
    })) {
      if (value) redirectResponse.headers.set(key, value);
    }

    return redirectResponse;
  }

  // getClaims() vérifie la signature du JWT à chaque appel. getSession() ne
  // vérifie rien et ne doit jamais servir à autoriser une requête.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const pathname = request.nextUrl.pathname;

  if (!claims?.sub && isProtectedPath(pathname)) {
    const loginUrl = new URL('/login', request.url);
    const next = `${pathname}${request.nextUrl.search}`;
    loginUrl.searchParams.set('next', next);
    return redirectWithSession(`${loginUrl.pathname}${loginUrl.search}`);
  }

  // Garde avant rendu pour `/admin` : évite une coquille HTTP 200 suivie d'une
  // redirection en flux. `requireAdmin()` reste la vérification finale dans la page.
  if (claims?.sub && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    const { data: isAdmin, error } = await supabase.rpc('is_admin');

    // En cas d'erreur, on refuse l'accès plutôt que de l'autoriser par défaut.
    if (error || isAdmin !== true) {
      return redirectWithSession('/dashboard');
    }
  }

  return response;
}
