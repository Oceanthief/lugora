-- Fatia 9, Entrega 1: seguir e perfil privado (seções 7.13 e 9.3).
--
-- A tabela follows existe desde a Fatia 2, sem escrita pela API. Aqui entram as políticas de seguir,
-- deixar de seguir, aceitar e recusar, e o perfil privado, em que seguir exige aprovação.
-- Decisões do Victor em 23/12/2026: o perfil privado só muda o seguir (visita pública continua
-- pública para quem está logado); as listas de quem segue e de seguidores são só da própria pessoa,
-- e os números aparecem para todo mundo no perfil.

-- 1. Perfil privado. Qualquer pessoa logada lê o valor, porque o botão precisa dizer "Pedir para
--    seguir" em vez de "Seguir"; só a dona muda, pela política de update que já existe.
alter table public.profiles add column is_private boolean not null default false;
grant update (is_private) on table public.profiles to authenticated;

-- 2. Os @ "seguindo" e "seguidores" passam a ser endereços do perfil: ficam reservados, como os outros.
alter table public.profiles drop constraint profiles_username_reserved;
alter table public.profiles
  add constraint profiles_username_reserved
  check (username not in ('completar', 'ja-estive', 'favoritos', 'seguindo', 'seguidores'));

-- 3. Seguir. Quem segue é sempre quem está logado: o banco preenche, e a API só manda quem seguir.
alter table public.follows alter column follower_id set default auth.uid();

-- O status é decidido pelo banco, nunca pela API: perfil público vira "active" na hora; perfil
-- privado vira "pending", até a dona aceitar. Vale quando é a própria pessoa seguindo, pela API;
-- uma carga feita sem sessão (seed, testes, administração) fica com o status que mandou. Roda com
-- as permissões de quem segue: o perfil de quem é seguido é lido pela política de profiles, e quem
-- não pode ver o perfil não consegue seguir.
create function private.set_follow_status()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  select case when profile.is_private then 'pending' else 'active' end
    into new.status
  from public.profiles as profile
  where profile.id = new.followee_id;

  if new.status is null then
    raise exception 'profile_not_found' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger follows_set_status
  before insert on public.follows
  for each row execute function private.set_follow_status();

-- Seguir: só em nome próprio.
create policy follows_insert_own on public.follows
  for insert to authenticated
  with check (follower_id = (select auth.uid()));

-- Aceitar: só quem é seguida, só um pedido pendente, e só para "active". Nada volta a "pending".
create policy follows_update_accept on public.follows
  for update to authenticated
  using (followee_id = (select auth.uid()) and status = 'pending')
  with check (followee_id = (select auth.uid()) and status = 'active');

-- Deixar de seguir ou cancelar o pedido (quem segue); recusar o pedido ou tirar a seguidora (quem é seguida).
create policy follows_delete_own on public.follows
  for delete to authenticated
  using (follower_id = (select auth.uid()) or followee_id = (select auth.uid()));

grant insert (followee_id) on table public.follows to authenticated;
grant update (status) on table public.follows to authenticated;
grant delete on table public.follows to authenticated;

-- 4. Quando um perfil deixa de ser privado, os pedidos que esperavam são aceitos: é o que a pessoa
--    quis dizer ao abrir o perfil. Roda com as permissões da dona, que a política de update já deixa aceitar.
create function private.accept_pending_follows()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.is_private and not new.is_private then
    update public.follows
      set status = 'active'
      where followee_id = new.id and status = 'pending';
  end if;
  return new;
end;
$$;

create trigger profiles_accept_pending_follows
  after update of is_private on public.profiles
  for each row execute function private.accept_pending_follows();

-- 5. Os números de quem segue e de seguidores, para o perfil de qualquer pessoa. Roda com as
--    permissões do dono porque conta linhas que quem vê não pode ler (cada pessoa só lê as próprias
--    relações). É segura porque só devolve dois números, de relações já aceitas, e só para quem
--    concluiu o cadastro. O teste 00_guardrails lista as funções assim.
create function public.follow_counts(p_username text)
returns table (followers integer, following integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::integer from public.follows as follow
      where follow.followee_id = profile.id and follow.status = 'active'),
    (select count(*)::integer from public.follows as follow
      where follow.follower_id = profile.id and follow.status = 'active')
  from public.profiles as profile
  where profile.username = p_username
    and (select auth.uid()) is not null
    and exists (select 1 from public.profiles_private as me where me.user_id = (select auth.uid()));
$$;

revoke execute on function public.follow_counts(text) from public, anon;
grant execute on function public.follow_counts(text) to authenticated;
