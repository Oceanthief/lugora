-- Fatia 5, Entrega 2: avisar que um lugar mudou (D2 e D3 da seção 7.2).
-- Dois avisos de "fechou de vez", de pessoas diferentes, fecham o lugar. Duas sugestões iguais
-- corrigem a categoria. Os outros avisos ficam guardados para revisão.

-- 1. Parâmetros.
insert into public.app_parameters (key, value, description) values
  (
    'place_flag_min_visits',
    '3',
    'Informar problema: quantas visitas a pessoa precisa ter registrado para avisar (D2).'
  ),
  (
    'place_close_flags',
    '2',
    'Informar problema: quantas pessoas precisam avisar que o lugar fechou de vez (D2).'
  ),
  (
    'place_close_quiet_period',
    '"6 months"',
    'Informar problema: se o lugar já teve visita e nenhuma neste período, 1 aviso basta para fechar (D2, ADR 0014).'
  ),
  (
    'place_category_flags',
    '2',
    'Informar problema: quantas pessoas precisam sugerir a mesma categoria para corrigi-la (D3).'
  );

-- 2. Os avisos. Um por pessoa, lugar e tipo: avisar de novo renova o mesmo. Sem texto livre, que
-- precisaria de moderação. Somem junto com a conta de quem avisou; o que já mudou no lugar fica.
create table public.place_flags (
  place_id uuid not null references public.places (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('closed_permanently', 'closed_temporarily', 'moved', 'wrong_category', 'duplicate')),
  suggested_category text,
  -- "confirmed": virou mudança no lugar. "canceled": houve visita depois do aviso.
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'canceled')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  primary key (place_id, user_id, kind),
  constraint place_flags_category_only_for_wrong_category check ((kind = 'wrong_category') = (suggested_category is not null)),
  constraint place_flags_resolved_has_date check ((status = 'pending') = (resolved_at is null))
);

create index place_flags_user_id_idx on public.place_flags (user_id);

alter table public.place_flags enable row level security;

-- Cada pessoa vê só os próprios avisos. Ninguém sabe quem avisou nem quantos avisos um lugar tem.
create policy place_flags_select_own on public.place_flags
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Só o lugar e o tipo, para a tela dizer "você já avisou". O andamento não sai: "cancelado" diria que
-- alguém esteve lá depois do aviso. Sem insert, update e delete: só flag_place escreve aqui.
revoke all on table public.place_flags from anon, authenticated;
grant select (place_id, kind) on table public.place_flags to authenticated;

-- 3. Manda um aviso e, se for o caso, muda o lugar.
--
-- Roda com as permissões do dono porque a API não altera lugares, e porque a conta usa avisos de
-- outras pessoas, que ninguém pode ler. É segura porque: grava sempre para auth.uid(), nunca para um
-- id recebido; só aceita lugar que a pessoa vê; não devolve nada; e confere tudo antes de gravar,
-- para nenhuma mensagem de erro trazer uma linha do banco. O teste 00_guardrails lista as funções assim.
--
-- As visitas que entram na conta são só as públicas que já apareceram, que todo mundo vê: um lugar
-- que fecha, ou que não fecha, não revela uma visita escondida (seção 9.3).
create function public.flag_place(p_place_id uuid, p_kind text, p_suggested_category text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_place_category text;
  v_is_visitable boolean;
  v_is_sensitive boolean;
  v_flags integer;
  v_quiet_since timestamptz;
begin
  if p_kind is null
    or p_kind not in ('closed_permanently', 'closed_temporarily', 'moved', 'wrong_category', 'duplicate')
  then
    raise exception 'invalid_flag_kind';
  end if;

  if p_kind = 'wrong_category' then
    select bool_or(map.is_visitable), bool_or(map.is_sensitive)
    into v_is_visitable, v_is_sensitive
    from public.category_map as map
    where map.category = p_suggested_category;

    if v_is_visitable is null then
      raise exception 'invalid_place_category';
    end if;
  else
    p_suggested_category := null;
  end if;

  if not exists (select 1 from public.profiles_private as profile where profile.user_id = v_user_id) then
    raise exception 'signup_required';
  end if;

  -- Contra abuso (D2): só quem já usa o app avisa.
  if (select count(*) from public.visits as visit where visit.user_id = v_user_id) < (
    select (parameter.value #>> '{}')::int
    from public.app_parameters as parameter
    where parameter.key = 'place_flag_min_visits'
  ) then
    raise exception 'not_enough_visits';
  end if;

  -- O mesmo lugar que a pessoa vê, e ainda aberto. "for update": dois avisos ao mesmo tempo entram em
  -- fila, e o segundo conta com o primeiro.
  select coalesce(place.category_override, place.category, '')
  into v_place_category
  from public.places as place
  where place.id = p_place_id
    and place.status in ('active', 'pending')
    and (
      place.visible_at <= now()
      or exists (
        select 1 from public.visits as visit
        where visit.place_id = place.id
          and visit.user_id = v_user_id
      )
    )
  for update;

  if not found then
    raise exception 'place_not_found';
  end if;

  -- Condomínio não é lugar para visitar (D3), e duas pessoas não podem transformá-lo em um.
  if v_place_category = 'residential' then
    raise exception 'place_not_visitable';
  end if;

  if p_suggested_category = v_place_category then
    raise exception 'same_place_category';
  end if;

  insert into public.place_flags (place_id, user_id, kind, suggested_category)
  values (p_place_id, v_user_id, p_kind, p_suggested_category)
  on conflict (place_id, user_id, kind) do update
    set suggested_category = excluded.suggested_category,
        status = 'pending',
        created_at = now(),
        resolved_at = null;

  if p_kind in ('closed_permanently', 'closed_temporarily') then
    -- Uma visita depois do aviso cancela a pendência (D2). Vale a data da visita, e não só a do
    -- registro: registrar hoje uma visita do mês passado não prova que o lugar está aberto.
    update public.place_flags as flag
    set status = 'canceled', resolved_at = now()
    where flag.place_id = p_place_id
      and flag.kind in ('closed_permanently', 'closed_temporarily')
      and flag.status = 'pending'
      and exists (
        select 1 from public.visits as visit
        where visit.place_id = flag.place_id
          and visit.visibility = 'public'
          and visit.publish_at <= now()
          and visit.created_at > flag.created_at
          and visit.visited_on >= (timezone('America/Sao_Paulo', flag.created_at))::date
      );
  end if;

  if p_kind = 'closed_permanently' then
    select count(*) into v_flags
    from public.place_flags as flag
    where flag.place_id = p_place_id
      and flag.kind = 'closed_permanently'
      and flag.status = 'pending';

    v_quiet_since := now() - (
      select (parameter.value #>> '{}')::interval
      from public.app_parameters as parameter
      where parameter.key = 'place_close_quiet_period'
    );

    if v_flags >= (
      select (parameter.value #>> '{}')::int
      from public.app_parameters as parameter
      where parameter.key = 'place_close_flags'
    )
    -- Um aviso só basta se o lugar já teve visita, e nenhuma nos últimos 6 meses (ADR 0014). A visita
    -- antiga precisa ser de outra pessoa e registrada na época: senão, bastaria registrar hoje uma
    -- visita com data do ano passado para fechar o lugar sozinho.
    or (
      exists (
        select 1 from public.visits as visit
        where visit.place_id = p_place_id
          and visit.user_id <> v_user_id
          and visit.visibility = 'public'
          and visit.publish_at <= now()
          and visit.created_at < v_quiet_since
      )
      and not exists (
        select 1 from public.visits as visit
        where visit.place_id = p_place_id
          and visit.visibility = 'public'
          and visit.publish_at <= now()
          and visit.visited_on >= v_quiet_since::date
      )
    ) then
      update public.places set status = 'closed' where id = p_place_id;

      update public.place_flags as flag
      set status = 'confirmed', resolved_at = now()
      where flag.place_id = p_place_id
        and flag.kind = 'closed_permanently'
        and flag.status = 'pending';
    end if;
  elsif p_kind = 'wrong_category' then
    select count(*) into v_flags
    from public.place_flags as flag
    where flag.place_id = p_place_id
      and flag.kind = 'wrong_category'
      and flag.status = 'pending'
      and flag.suggested_category = p_suggested_category;

    if v_flags >= (
      select (parameter.value #>> '{}')::int
      from public.app_parameters as parameter
      where parameter.key = 'place_category_flags'
    ) then
      -- A correção liga a proteção de lugar sensível (D5), mas nunca a desliga: duas pessoas não
      -- podem fazer as visitas a um hospital nascerem públicas. Esse caso vai para a revisão.
      update public.places
      set category_override = p_suggested_category,
          is_visitable = v_is_visitable,
          is_sensitive = is_sensitive or v_is_sensitive
      where id = p_place_id;

      update public.place_flags as flag
      set status = 'confirmed', resolved_at = now()
      where flag.place_id = p_place_id
        and flag.kind = 'wrong_category'
        and flag.status = 'pending'
        and flag.suggested_category = p_suggested_category;
    end if;
  end if;
end;
$$;

revoke execute on function public.flag_place(uuid, text, text) from public, anon;
grant execute on function public.flag_place(uuid, text, text) to authenticated;

-- 4. O que espera revisão. Fica no schema private, fora da API: só quem administra o banco lê. Não
-- diz quem avisou. O painel de moderação é da Fase 2.
create view private.place_reviews as
  -- Os avisos que nunca mudam o lugar sozinhos.
  select
    flag.kind as reason,
    place.id as place_id,
    place.name,
    place.address,
    count(*)::int as flags,
    max((timezone('America/Sao_Paulo', flag.created_at))::date) as last_on
  from public.place_flags as flag
  join public.places as place on place.id = flag.place_id
  where flag.status = 'pending'
    and flag.kind in ('closed_temporarily', 'moved', 'duplicate')
    and place.status in ('active', 'pending')
  group by flag.kind, place.id
  union all
  -- A categoria foi corrigida para uma comum, e a marca de sensível continua ligada.
  select 'still_sensitive', place.id, place.name, place.address, 0, null
  from public.places as place
  where place.is_sensitive
    and place.category_override is not null
    and not exists (
      select 1 from public.category_map as map
      where map.category = place.category_override and map.is_sensitive
    )
  union all
  -- "Reabriu?" (D2): fechou pelos avisos e, depois, teve visita pública ou um lugar novo de mesmo
  -- nome ali.
  select 'reopened', place.id, place.name, place.address, 0, null
  from public.places as place
  join (
    select flag.place_id, max(flag.resolved_at) as closed_at
    from public.place_flags as flag
    where flag.kind = 'closed_permanently' and flag.status = 'confirmed'
    group by flag.place_id
  ) as closing on closing.place_id = place.id
  where place.status = 'closed'
    and (
      exists (
        select 1 from public.visits as visit
        where visit.place_id = place.id
          and visit.visibility = 'public'
          and visit.publish_at <= now()
          and visit.created_at > closing.closed_at
      )
      or exists (
        select 1 from public.places as other
        where other.origin = 'user'
          and other.status in ('active', 'pending')
          and other.visible_at <= now()
          and other.created_at > closing.closed_at
          and private.normalize_search_text(other.name) = private.normalize_search_text(place.name)
          and extensions.ST_DWithin(
            other.location,
            place.location,
            (
              select (parameter.value #>> '{}')::double precision
              from public.app_parameters as parameter
              where parameter.key = 'place_same_name_radius_meters'
            )
          )
      )
    );

revoke all on table private.place_reviews from public, anon, authenticated;

-- 5. O mapa e o histórico da própria pessoa dizem qual lugar fechou: ele some da busca, mas a
-- memória fica (D2). Só a coluna is_closed é nova. Uma coluna nova no resultado obriga a recriar a
-- função, com as permissões.
drop function public.my_visited_places();

create function public.my_visited_places()
returns table (
  place_id uuid,
  name text,
  category text,
  latitude double precision,
  longitude double precision,
  city_id uuid,
  city_name text,
  city_state text,
  city_latitude double precision,
  city_longitude double precision,
  country_code text,
  is_resident boolean,
  rating numeric,
  last_visited_on date,
  visit_count integer,
  away_visit_count integer,
  is_closed boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select visit.place_id, visit.rating, visit.visited_on, visit.is_resident, visit.created_at
    from public.visits as visit
    where visit.user_id = (select auth.uid())
  ),
  -- No mesmo dia, vale a registrada por último.
  latest as (
    select distinct on (mine.place_id)
      mine.place_id, mine.rating, mine.visited_on, mine.is_resident
    from mine
    order by mine.place_id, mine.visited_on desc, mine.created_at desc
  ),
  counts as (
    select
      mine.place_id,
      count(*)::integer as visit_count,
      (count(*) filter (where not mine.is_resident))::integer as away_visit_count
    from mine
    group by mine.place_id
  ),
  -- Um ponto dentro do limite de cada cidade visitada, calculado uma vez por cidade.
  visited_cities as (
    select distinct place.city_id
    from latest
    join public.places as place on place.id = latest.place_id
  ),
  city_points as (
    select
      city.id,
      city.name,
      city.state,
      country.iso_code,
      extensions.ST_PointOnSurface(city.boundary::extensions.geometry) as point
    from visited_cities
    join public.cities as city on city.id = visited_cities.city_id
    join public.countries as country on country.id = city.country_id
  )
  select
    place.id,
    place.name,
    coalesce(place.category_override, place.category),
    extensions.ST_Y(place.location::extensions.geometry),
    extensions.ST_X(place.location::extensions.geometry),
    city_points.id,
    city_points.name,
    city_points.state,
    extensions.ST_Y(city_points.point),
    extensions.ST_X(city_points.point),
    city_points.iso_code,
    latest.is_resident,
    latest.rating,
    latest.visited_on,
    counts.visit_count,
    counts.away_visit_count,
    place.status = 'closed'
  from latest
  join counts on counts.place_id = latest.place_id
  join public.places as place on place.id = latest.place_id
  join city_points on city_points.id = place.city_id
  order by latest.visited_on desc, place.name;
$$;

revoke execute on function public.my_visited_places() from public, anon;
grant execute on function public.my_visited_places() to authenticated;
