import { cache } from 'react';
import { getTemplateBySlug } from './service';

/** Partagé entre `generateMetadata()` et la page de détail pour une seule lecture. */
export const loadDetailTemplate = cache(async (slug: string) => getTemplateBySlug(slug));
