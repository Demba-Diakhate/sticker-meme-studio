-- Phase 6 — suivi des uploads validés et contrôle de la publication.
--
-- Les fichiers sont validés côté serveur (signature binaire + métadonnées Sharp)
-- avant d'être écrits dans le bucket public `creations`. Les écritures de cette
-- table et de `public.creations` sont réservées au serveur : seul le client
-- `service_role`, isolé dans `src/lib/supabase/service-role.ts`, les effectue
-- après authentification et validation. Aucune clé n'est exposée au navigateur.

create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  creation_id uuid references public.creations(id) on delete set null,
  type varchar(20) not null check (type in ('meme', 'sticker')),
  storage_path text not null unique,
  thumbnail_path text not null unique,
  image_url text not null,
  thumbnail_url text not null,
  mime_type varchar(20) not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  byte_length integer not null check (byte_length > 0 and byte_length <= 5242880),
  status varchar(20) not null default 'pending' check (status in ('pending', 'used', 'deleted')),
  created_at timestamptz not null default now(),
  used_at timestamptz
);

create index if not exists uploads_user_idx on public.uploads(user_id);
create index if not exists uploads_status_idx on public.uploads(status);

alter table public.uploads enable row level security;

-- Lecture par le propriétaire uniquement. Aucune politique d'écriture :
-- les mutations passent par l'API et son client service_role serveur.
drop policy if exists "uploads_select_own" on public.uploads;
create policy "uploads_select_own" on public.uploads
  for select to authenticated
  using (user_id = (select auth.uid()));

-- La publication est une opération de confiance : validation par l'API uniquement.
-- Le client service_role conserve les droits d'insertion nécessaires.
drop policy if exists "creations_insert_own" on public.creations;

-- Le bucket public `creations` n'est accessible en écriture qu'au serveur :
-- sans ces policies, un utilisateur authentifié pourrait contourner la validation
-- binaire et déposer directement un fichier non vérifié. La lecture reste publique.
drop policy if exists "storage_owner_insert_creations" on storage.objects;
drop policy if exists "storage_owner_update_creations" on storage.objects;
drop policy if exists "storage_owner_delete_creations" on storage.objects;
