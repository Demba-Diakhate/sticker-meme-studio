import { cache } from 'react';
import { getContentTemplateBySlug } from './content-templates';
import { getTemplateBySlug } from './service';

/**
 * Partagé entre `generateMetadata()` et la page de détail pour une seule lecture.
 * Le catalogue statique (content/templates.json) est servi en priorité, sans
 * appel réseau ; la base reste un repli pour d'éventuels modèles administrés.
 */
export const loadDetailTemplate = cache(async (slug: string) => {
  const contentTemplate = getContentTemplateBySlug(slug);
  if (contentTemplate) return contentTemplate;
  try {
    return await getTemplateBySlug(slug);
  } catch {
    return null;
  }
});
