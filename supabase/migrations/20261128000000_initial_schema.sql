-- ============================================================================
-- Meme & Sticker Studio — schéma initial (Phase 1)
-- Tous les identifiants sont des UUID, toutes les dates des timestamptz.
-- La sécurité repose sur RLS + vérifications serveur, jamais sur le frontend.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Fonctions utilitaires
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username varchar(30) unique,
  display_name varchar(100),
  avatar_url text,
  bio text,
  role varchar(20) not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  constraint profiles_username_format check (
    username is null or username ~ '^[A-Za-z0-9_-]{3,30}$'
  )
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  slug varchar(120) not null unique,
  description text,
  type varchar(20) not null default 'both' check (type in ('meme', 'sticker', 'both')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  title varchar(150) not null,
  slug varchar(180) not null unique,
  description text,
  type varchar(20) not null check (type in ('meme', 'sticker')),
  thumbnail_url text,
  asset_url text,
  project_data jsonb,
  status varchar(20) not null default 'draft' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title varchar(150) not null default 'Sans titre',
  type varchar(20) not null check (type in ('meme', 'sticker')),
  canvas_data jsonb not null,
  thumbnail_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  title varchar(150) not null,
  description text,
  type varchar(20) not null check (type in ('meme', 'sticker')),
  slug varchar(180) not null unique,
  image_url text not null,
  thumbnail_url text,
  file_format varchar(10) not null,
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  status varchar(20) not null default 'published' check (status in ('published', 'hidden', 'removed')),
  likes_count integer not null default 0 check (likes_count >= 0),
  downloads_count integer not null default 0 check (downloads_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  creation_id uuid not null references public.creations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, creation_id)
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  creation_id uuid not null references public.creations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, creation_id)
);

create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  user_id uuid references auth.users(id) on delete set null,
  creation_id uuid not null references public.creations(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  creation_id uuid not null references public.creations(id) on delete cascade,
  reason varchar(50) not null check (
    reason in ('copyright', 'inappropriate', 'harassment', 'spam', 'other')
  ),
  description text,
  status varchar(20) not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete restrict,
  creation_id uuid not null references public.creations(id) on delete cascade,
  action varchar(30) not null,
  reason text,
  created_at timestamptz not null default now()
);

-- Source de confiance pour le rôle administrateur : la table profiles.
-- Définie après les tables pour que la relation existe au moment de la création.
-- SECURITY DEFINER permet d'éviter une récursion de la politique RLS de profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Index
-- ---------------------------------------------------------------------------

create index if not exists templates_category_idx on public.templates(category_id);
create index if not exists templates_status_idx on public.templates(status);
create index if not exists projects_user_idx on public.projects(user_id);
create index if not exists creations_user_idx on public.creations(user_id);
create index if not exists creations_category_idx on public.creations(category_id);
create index if not exists creations_status_type_idx on public.creations(status, type);
create index if not exists creations_created_idx on public.creations(created_at desc);
create index if not exists likes_creation_idx on public.likes(creation_id);
create index if not exists favorites_user_idx on public.favorites(user_id);
create index if not exists downloads_creation_idx on public.downloads(creation_id);
create index if not exists reports_status_idx on public.reports(status);
create index if not exists moderation_logs_creation_idx on public.moderation_logs(creation_id);

-- ---------------------------------------------------------------------------
-- Triggers de mise à jour et de cohérence
-- ---------------------------------------------------------------------------

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists templates_set_updated_at on public.templates;
create trigger templates_set_updated_at before update on public.templates
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists creations_set_updated_at on public.creations;
create trigger creations_set_updated_at before update on public.creations
  for each row execute function public.set_updated_at();

-- Création automatique du profil : le rôle est forcé à 'user', quelle que soit
-- la valeur éventuellement présente dans les métadonnées modifiables.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    nullif(
      trim(
        coalesce(
          new.raw_user_meta_data ->> 'display_name',
          split_part(coalesce(new.email, ''), '@', 1)
        )
      ),
      ''
    ),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Empêche un utilisateur de changer son rôle ou son identité.
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or (
       new.role is distinct from old.role
       and not (current_user in ('postgres', 'service_role') or public.is_admin())
     ) then
    raise exception 'Les champs protégés du profil ne peuvent pas être modifiés';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_fields on public.profiles;
create trigger profiles_guard_fields before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- Les compteurs ne sont modifiables que par les triggers internes ou l'admin.
-- pg_trigger_depth() > 1 désigne les mises à jour déclenchées par un trigger.
create or replace function public.guard_creation_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() <= 1
     and not (current_user in ('postgres', 'service_role') or public.is_admin())
     and (
       new.user_id is distinct from old.user_id
       or new.slug is distinct from old.slug
       or new.status is distinct from old.status
       or new.likes_count is distinct from old.likes_count
       or new.downloads_count is distinct from old.downloads_count
     ) then
    raise exception 'Les champs protégés de la création ne peuvent pas être modifiés';
  end if;
  return new;
end;
$$;

drop trigger if exists creations_guard_fields on public.creations;
create trigger creations_guard_fields before update on public.creations
  for each row execute function public.guard_creation_fields();

create or replace function public.handle_like_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.creations
      set likes_count = greatest(0, likes_count + 1)
      where id = new.creation_id;
    return new;
  end if;

  update public.creations
    set likes_count = greatest(0, likes_count - 1)
    where id = old.creation_id;
  return old;
end;
$$;

drop trigger if exists likes_update_counter on public.likes;
create trigger likes_update_counter after insert or delete on public.likes
  for each row execute function public.handle_like_change();

create or replace function public.handle_download_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.creations
    set downloads_count = downloads_count + 1
    where id = new.creation_id;
  return new;
end;
$$;

drop trigger if exists downloads_update_counter on public.downloads;
create trigger downloads_update_counter after insert on public.downloads
  for each row execute function public.handle_download_change();

-- Enregistrement d'un téléchargement avec clé d'idempotence (appel serveur).
create or replace function public.record_download(
  p_idempotency_key uuid,
  p_creation_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := 0;
begin
  if not exists (
    select 1 from public.creations
    where id = p_creation_id and status = 'published'
  ) then
    return false;
  end if;

  insert into public.downloads (idempotency_key, user_id, creation_id)
  values (p_idempotency_key, (select auth.uid()), p_creation_id)
  on conflict (idempotency_key) do nothing;

  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

grant execute on function public.record_download(uuid, uuid) to anon, authenticated;

create or replace function public.guard_report_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.reporter_id is distinct from old.reporter_id
    or new.creation_id is distinct from old.creation_id
  ) and not (current_user in ('postgres', 'service_role') or public.is_admin()) then
    raise exception 'Le signalement ne peut pas être réassigné';
  end if;
  return new;
end;
$$;

drop trigger if exists reports_guard_fields on public.reports;
create trigger reports_guard_fields before update on public.reports
  for each row execute function public.guard_report_fields();

-- ---------------------------------------------------------------------------
-- Vue publique : expose uniquement les champs publics du profil (pas le rôle).
-- ---------------------------------------------------------------------------

create or replace view public.public_profiles with (security_barrier = true) as
select id, username, display_name, avatar_url, bio, created_at
from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.templates enable row level security;
alter table public.projects enable row level security;
alter table public.creations enable row level security;
alter table public.likes enable row level security;
alter table public.favorites enable row level security;
alter table public.downloads enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_logs enable row level security;

-- profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- categories
drop policy if exists "categories_read_active" on public.categories;
create policy "categories_read_active" on public.categories
  for select to anon, authenticated
  using (is_active or public.is_admin());

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write" on public.categories
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- templates
drop policy if exists "templates_read_active" on public.templates;
create policy "templates_read_active" on public.templates
  for select to anon, authenticated
  using (
    status = 'active'
    and exists (
      select 1 from public.categories c
      where c.id = category_id and c.is_active
    )
  );

drop policy if exists "templates_admin_write" on public.templates;
create policy "templates_admin_write" on public.templates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- projects
drop policy if exists "projects_owner_all" on public.projects;
create policy "projects_owner_all" on public.projects
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- creations
drop policy if exists "creations_read" on public.creations;
create policy "creations_read" on public.creations
  for select to anon, authenticated
  using (
    status = 'published'
    or user_id = (select auth.uid())
    or public.is_admin()
  );

drop policy if exists "creations_insert_own" on public.creations;
create policy "creations_insert_own" on public.creations
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "creations_update_own_or_admin" on public.creations;
create policy "creations_update_own_or_admin" on public.creations
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "creations_delete_own_or_admin" on public.creations;
create policy "creations_delete_own_or_admin" on public.creations
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- likes : lecture personnelle, insertion par l'utilisateur authentifié.
drop policy if exists "likes_select_own_or_admin" on public.likes;
create policy "likes_select_own_or_admin" on public.likes
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "likes_insert_own" on public.likes;
create policy "likes_insert_own" on public.likes
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "likes_delete_own" on public.likes;
create policy "likes_delete_own" on public.likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- favorites
drop policy if exists "favorites_owner_select" on public.favorites;
create policy "favorites_owner_select" on public.favorites
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "favorites_owner_insert" on public.favorites;
create policy "favorites_owner_insert" on public.favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "favorites_owner_delete" on public.favorites;
create policy "favorites_owner_delete" on public.favorites
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- downloads : aucune lecture côté client, écriture via record_download().
drop policy if exists downloads_no_select on public.downloads;
create policy downloads_no_select on public.downloads
  for select to anon, authenticated
  using (false);

-- reports
drop policy if exists "reports_insert_authenticated" on public.reports;
create policy "reports_insert_authenticated" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'pending');

drop policy if exists "reports_admin_select" on public.reports;
create policy "reports_admin_select" on public.reports
  for select to authenticated
  using (public.is_admin());

drop policy if exists "reports_admin_update" on public.reports;
create policy "reports_admin_update" on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- moderation_logs
drop policy if exists "moderation_logs_admin_select" on public.moderation_logs;
create policy "moderation_logs_admin_select" on public.moderation_logs
  for select to authenticated
  using (public.is_admin());

drop policy if exists "moderation_logs_admin_insert" on public.moderation_logs;
create policy "moderation_logs_admin_insert" on public.moderation_logs
  for insert to authenticated
  with check (public.is_admin() and admin_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Storage : buckets et politiques
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('creations', 'creations', true, 5242880, array['image/webp', 'image/png', 'image/jpeg']),
  ('thumbnails', 'thumbnails', true, 2097152, array['image/webp', 'image/png']),
  ('projects', 'projects', false, 10485760, array['image/webp', 'image/png', 'image/jpeg']),
  ('templates', 'templates', true, 10485760, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- storage.objects possède déjà RLS dans Supabase et appartient à
-- supabase_storage_admin : ALTER TABLE nécessiterait la propriété de la table.
-- Les policies ci-dessous suffisent et sont créées avec les droits de migration.

drop policy if exists "storage_public_read_creations" on storage.objects;
create policy "storage_public_read_creations" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'creations');

drop policy if exists "storage_public_read_thumbnails" on storage.objects;
create policy "storage_public_read_thumbnails" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'thumbnails');

drop policy if exists "storage_public_read_templates" on storage.objects;
create policy "storage_public_read_templates" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'templates');

-- creations/<type>/<user-id>/<creation-id>.<ext>
drop policy if exists "storage_owner_insert_creations" on storage.objects;
create policy "storage_owner_insert_creations" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'creations'
    and (storage.foldername(name))[1] = 'creations'
    and (storage.foldername(name))[3] = (select auth.uid())::text
  );

drop policy if exists "storage_owner_update_creations" on storage.objects;
create policy "storage_owner_update_creations" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'creations'
    and (storage.foldername(name))[3] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'creations'
    and (storage.foldername(name))[3] = (select auth.uid())::text
  );

drop policy if exists "storage_owner_delete_creations" on storage.objects;
create policy "storage_owner_delete_creations" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'creations'
    and (storage.foldername(name))[3] = (select auth.uid())::text
  );

-- thumbnails/<user-id>/<file> et projects/<user-id>/<file>
drop policy if exists "storage_owner_all_thumbnails" on storage.objects;
create policy "storage_owner_all_thumbnails" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "storage_owner_all_projects" on storage.objects;
create policy "storage_owner_all_projects" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'projects'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'projects'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "storage_admin_all_templates" on storage.objects;
create policy "storage_admin_all_templates" on storage.objects
  for all to authenticated
  using (bucket_id = 'templates' and public.is_admin())
  with check (bucket_id = 'templates' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Catégories de base (taxonomie réelle, aucune donnée utilisateur fictive)
-- ---------------------------------------------------------------------------

insert into public.categories (name, slug, description, type, is_active)
values
  ('Réactions', 'reactions', 'Expressions et réactions du quotidien', 'both', true),
  ('Humour', 'humour', 'Blagues et situations comiques', 'both', true),
  ('Animaux', 'animaux', 'Chats, chiens et autres compagnons', 'both', true),
  ('Travail', 'travail', 'Bureau, réunions et deadlines', 'both', true),
  ('Célébrations', 'celebrations', 'Anniversaires, fêtes et événements', 'both', true),
  ('Stickers texte', 'stickers-texte', 'Mots et phrases en autocollant', 'sticker', true)
on conflict (slug) do nothing;
