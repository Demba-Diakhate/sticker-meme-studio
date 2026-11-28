import { cache } from 'react';
import { getCreationBySlug } from './service';

/**
 * Mémoïsé par requête : `generateMetadata` et la page partagent la même lecture.
 */
export const loadDetailCreation = cache(
  async (slug: string, type: 'meme' | 'sticker') => getCreationBySlug(slug, type)
);
