import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/supabase/config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/dashboard',
        '/editor/',
        '/editeur',
        '/favorites',
        '/my-creations',
        '/api/',
      ],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
