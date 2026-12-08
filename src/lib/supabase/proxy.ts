import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isUuid } from '@/features/creations/validation';
import { hasContentTemplate } from '@/features/library/content-templates';
import { isSlug } from '@/features/library/validation';
import { isProtectedPath } from '@/lib/permissions/routes';
import { getSupabasePublicConfig } from './config';

const SHARE_PATH = /^\/share\/([^/]+)\/?$/;
const DETAIL_PATH = /^\/(meme|sticker)\/([^/]+)\/?$/;
const TEMPLATE_PATH = /^\/modeles\/([^/]+)\/?$/;

function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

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

  /**
   * Avec Cache Components, un `notFound()` demandé après l'envoi de la coquille
   * laisse le statut HTTP à 200. Les pages publiques de détail vérifient donc
   * l'existence ici, avant le rendu, pour renvoyer un vrai 404.
   */
  const notFoundResponse = (): NextResponse => {
    const rewritten = NextResponse.rewrite(new URL('/not-found', request.url), { status: 404 });
    for (const cookie of response.cookies.getAll()) {
      rewritten.cookies.set(cookie.name, cookie.value, cookie);
    }
    rewritten.headers.set('cache-control', 'no-store');
    rewritten.headers.set('x-robots-tag', 'noindex');
    return rewritten;
  };

  const publishedCreationExists = async (
    column: 'id' | 'slug',
    value: string,
    type?: 'meme' | 'sticker'
  ): Promise<boolean> => {
    let query = supabase
      .from('creations')
      .select('id')
      .eq('status', 'published')
      .eq(column, value);
    if (type) query = query.eq('type', type);

    const { data, error } = await query.maybeSingle();
    // En cas d'erreur réseau, on laisse la page gérer l'indisponibilité :
    // un 503 n'est pas préférable à une page publique momentanément vide.
    if (error) return true;
    return Boolean(data);
  };

  const activeTemplateExists = async (slug: string): Promise<boolean> => {
    // Le catalogue statique (content/templates.json) est servi sans base.
    if (hasContentTemplate(slug)) return true;
    const { data: categories, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('is_active', true);
    // En cas d'erreur réseau, la page gère l'indisponibilité elle-même.
    if (categoryError) return true;
    const ids = (categories ?? []).map((category) => category.id as string);
    if (ids.length === 0) return false;

    const { data, error } = await supabase
      .from('templates')
      .select('id')
      .eq('slug', slug)
      .eq('status', 'active')
      .in('category_id', ids)
      .maybeSingle();
    if (error) return true;
    return Boolean(data);
  };

  const shareMatch = pathname.match(SHARE_PATH);
  if (shareMatch) {
    const id = decodeSegment(shareMatch[1]);
    if (!id || !isUuid(id) || !(await publishedCreationExists('id', id))) {
      return notFoundResponse();
    }
  }

  const detailMatch = pathname.match(DETAIL_PATH);
  if (detailMatch) {
    const type = detailMatch[1] as 'meme' | 'sticker';
    const slug = decodeSegment(detailMatch[2]);
    if (!slug || !isSlug(slug) || !(await publishedCreationExists('slug', slug, type))) {
      return notFoundResponse();
    }
  }

  const templateMatch = pathname.match(TEMPLATE_PATH);
  if (templateMatch) {
    const slug = decodeSegment(templateMatch[1]);
    if (!slug || !isSlug(slug) || !(await activeTemplateExists(slug))) {
      return notFoundResponse();
    }
  }

  return response;
}
