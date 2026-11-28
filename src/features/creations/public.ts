import 'server-only';

import { io } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';
import { CREATION_FIELDS, mapCreation } from './mapper';
import { CreationError } from './service';
import type { CreationItem } from './types';

type CreationRow = Database['public']['Tables']['creations']['Row'];

async function fetchCreation(id: string, publishedOnly: boolean): Promise<CreationItem | null> {
  // Cache Components : aucune lecture Supabase ne doit être prerenderée.
  await io();
  const supabase = await createClient();
  let builder = supabase
    .from('creations')
    .select(CREATION_FIELDS)
    .eq('id', id);
  if (publishedOnly) builder = builder.eq('status', 'published');

  const { data, error } = await builder.maybeSingle();
  if (error) throw new CreationError('Lecture de la création impossible.', 500);
  return data ? mapCreation(data as CreationRow) : null;
}

/** La RLS de `creations_read` masque les créations non publiées aux anonymes. */
export async function getCreationById(id: string): Promise<CreationItem | null> {
  return fetchCreation(id, false);
}

/** Lecture publique stricte pour la page de partage et ses métadonnées. */
export async function getPublishedCreationById(id: string): Promise<CreationItem | null> {
  return fetchCreation(id, true);
}
