-- Phase 7 — interactions et modération.
--
-- Les tables likes/favorites/reports/moderation_logs existent déjà dans la
-- migration initiale. Cette migration ajoute uniquement les opérations
-- atomiques réservées aux administrateurs : une décision sur un signalement et
-- une action de modération écrivent toujours une ligne dans moderation_logs.
-- Le client service_role reste seul autorisé à modifier directement le statut
-- d'une création (publication) ; les actions admin passent par ces RPC.

-- Le statut d'une création et les compteurs ne sont plus modifiables par un
-- client authentifié, y compris admin. Les fonctions SECURITY DEFINER ci-dessous
-- s'exécutent comme postgres et restent autorisées.
create or replace function public.guard_creation_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_trigger_depth() <= 1
     and current_user not in ('postgres', 'service_role')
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

-- Traite un signalement en attente. Retourne false si le signalement est
-- introuvable ou déjà traité ; toute décision est journalisée dans la même
-- transaction, sans suppression automatique de contenu.
create or replace function public.resolve_report(
  p_report_id uuid,
  p_status text,
  p_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creation_id uuid;
  v_action text;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs';
  end if;

  if p_status not in ('resolved', 'dismissed') then
    raise exception 'Statut de signalement invalide';
  end if;

  select creation_id into v_creation_id
  from public.reports
  where id = p_report_id and status = 'pending';

  if not found then
    return false;
  end if;

  update public.reports
    set status = p_status,
        resolved_at = now()
    where id = p_report_id;

  v_action := case when p_status = 'resolved' then 'report_resolved' else 'report_dismissed' end;

  insert into public.moderation_logs (admin_id, creation_id, action, reason)
  values (
    (select auth.uid()),
    v_creation_id,
    v_action,
    nullif(btrim(coalesce(p_note, '')), '')
  );

  return true;
end;
$$;

revoke all on function public.resolve_report(uuid, text, text) from public, anon;
grant execute on function public.resolve_report(uuid, text, text) to authenticated;

-- Change le statut de visibilité d'une création et journalise l'action.
-- Aucun signalement ne déclenche cette fonction : seule une décision humaine
-- authentifiée comme administrateur peut masquer ou retirer un contenu.
create or replace function public.moderate_creation(
  p_creation_id uuid,
  p_action text,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs';
  end if;

  if p_action not in ('hide', 'remove', 'restore') then
    raise exception 'Action de modération invalide';
  end if;

  if p_reason is null or btrim(p_reason) = '' then
    raise exception 'Une raison de modération est obligatoire';
  end if;

  v_status := case p_action
    when 'hide' then 'hidden'
    when 'remove' then 'removed'
    else 'published'
  end;

  update public.creations
    set status = v_status
    where id = p_creation_id and status is distinct from v_status;

  if not found then
    return false;
  end if;

  insert into public.moderation_logs (admin_id, creation_id, action, reason)
  values ((select auth.uid()), p_creation_id, p_action, btrim(p_reason));

  return true;
end;
$$;

revoke all on function public.moderate_creation(uuid, text, text) from public, anon;
grant execute on function public.moderate_creation(uuid, text, text) to authenticated;
