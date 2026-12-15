-- Achado da revisão de privacidade da Fatia 4 (04/12/2026). A data de publicação entregava, por
-- tabela, o que o ADR 0011 esconde. Visita em casa aparece 1 dia depois do registro; as visitas de
-- uma viagem aparecem todas no mesmo dia. Quem via as visitas de alguém deduzia a cidade onde a
-- pessoa mora e cada viagem dela, sem precisar de is_resident nem de trip_id.

-- 1. Ninguém lê publish_on pela API, nem a dona: a permissão vale para o papel, não para a linha.
revoke select (publish_on) on table public.visits from authenticated;

-- 2. A dona precisa da data das próprias visitas ("Aparece para os outros a partir de..."). Como a
-- coluna saiu da API, esta função roda com as permissões do dono do banco. Por isso ela só devolve
-- a data de visita de quem chama, só lê e não recebe nada além do id da visita.
create function public.my_visit_publish_on(p_visit_id uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select visit.publish_on
  from public.visits as visit
  where visit.id = p_visit_id
    and visit.user_id = (select auth.uid());
$$;

revoke execute on function public.my_visit_publish_on(uuid) from public, anon;
grant execute on function public.my_visit_publish_on(uuid) to authenticated;

-- 3. O registro rápido continua devolvendo a data, agora pela função acima. O resto não muda.
create or replace function public.create_visit(
  p_place_id uuid,
  p_visited_on date,
  p_rating numeric,
  p_tag_ids text[] default '{}',
  p_visibility text default null
)
returns table (id uuid, visibility text, publish_on date)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_visit_id uuid;
begin
  insert into public.visits as visit (place_id, visited_on, rating, visibility)
  values (p_place_id, p_visited_on, p_rating, p_visibility)
  returning visit.id into v_visit_id;

  insert into public.visit_tags (visit_id, tag_id)
  select v_visit_id, chosen.tag_id
  from (select distinct unnest(coalesce(p_tag_ids, '{}')) as tag_id) as chosen;

  return query
    select visit.id, visit.visibility, public.my_visit_publish_on(visit.id)
    from public.visits as visit
    where visit.id = v_visit_id;
end;
$$;

-- 4. "Publicar agora": antes devolvia publish_on direto do update. Agora são dois passos, porque o
-- update não enxerga mais a coluna. A visita de outra pessoa continua sem mudança e devolve nulo.
create or replace function public.publish_visit_now(p_visit_id uuid)
returns date
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.visits as visit
  set publish_at = now()
  where visit.id = p_visit_id
    and visit.user_id = (select auth.uid());

  return public.my_visit_publish_on(p_visit_id);
end;
$$;
