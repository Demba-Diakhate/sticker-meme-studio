-- Le compteur de likes est mis à jour par un trigger sur `likes`. Quand le like
-- vient d'un utilisateur qui n'est pas propriétaire de la création, la mise à
-- jour de `creations` était refusée par la RLS "creations_update_own_or_admin".
-- Le trigger s'exécute désormais comme postgres : le compteur reste une source
-- serveur, tout en fonctionnant pour tout visiteur authentifié.
create or replace function public.handle_like_change()
returns trigger
language plpgsql
security definer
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
