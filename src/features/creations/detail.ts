import { cache } from 'react';
import { getPublishedCreationById } from './public';

/** Une seule lecture publique partagée entre `generateMetadata` et la page. */
export const loadShareCreation = cache(async (id: string) => getPublishedCreationById(id));
