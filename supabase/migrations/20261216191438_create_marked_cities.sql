-- Fatia 6, Entrega 1: "Já estive" (seção 7.4, camada 1). A pessoa marca as cidades onde já esteve,
-- no Brasil e no exterior, sem registrar lugares. A lista do exterior vem do Overture, como pontos
-- (ADR 0015).

-- 1. Territórios. Porto Rico, Hong Kong ou Aruba têm cidades e código próprio, mas não são países.
-- Entram na tabela de países com uma marca e sem o contorno, que é pesado e ainda não tem uso. Como
-- eles aparecem no mapa e se contam como país fica para a Entrega 3.
alter table public.countries add column is_territory boolean not null default false;
alter table public.countries alter column boundary drop not null;
alter table public.countries add constraint countries_boundary_unless_territory
  check (boundary is not null or is_territory);

grant select (is_territory) on table public.countries to anon, authenticated;

-- 2. Cidades do exterior: um ponto, sem o contorno. As do Brasil continuam com o contorno, que diz
-- em que cidade fica cada lugar.
alter table public.cities alter column boundary drop not null;

-- O ponto da cidade no mapa. Antes, o mapa calculava um ponto dentro do contorno a cada abertura.
alter table public.cities add column location extensions.geography(Point, 4326);
-- Os outros nomes, separados por ";": quem digita "London" ou "Londres" acha a mesma cidade.
alter table public.cities add column other_names text;
-- De 0 a 100, do Overture: põe Paris, na França, antes de Paris, no Texas.
alter table public.cities add column prominence smallint not null default 0
  check (prominence between 0 and 100);
-- O nome e os outros nomes, prontos para a busca. Em places, esta coluna é calculada pelo Postgres
-- (generated). Aqui, criá-la assim regravaria a tabela inteira, com os contornos: por um instante, o
-- banco da nuvem passaria do limite de 500 MB. O gatilho abaixo faz o mesmo papel.
alter table public.cities add column search_name text;

update public.cities
set
  location = extensions.ST_PointOnSurface(boundary::extensions.geometry)::extensions.geography,
  search_name = private.normalize_search_text(name);

alter table public.cities alter column location set not null;
alter table public.cities alter column search_name set not null;

create function private.prepare_city()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_name := private.normalize_search_text(new.name || ' ' || coalesce(new.other_names, ''));
  -- Sem um ponto escolhido, vale um dentro do contorno.
  if new.location is null then
    new.location := extensions.ST_PointOnSurface(new.boundary::extensions.geometry)::extensions.geography;
  end if;
  return new;
end;
$$;

create trigger cities_prepare
  before insert or update on public.cities
  for each row execute function private.prepare_city();

-- A busca e o mapa rodam com as permissões de quem está logado. O contorno continua fora da API.
grant select (location, other_names, prominence, search_name) on table public.cities to authenticated;

-- 3. A busca do cadastro continua só com as cidades do Brasil: é a cidade de residência.
create or replace function public.search_cities(p_query text)
returns table (id uuid, name text, state text)
language sql
stable
security invoker
set search_path = ''
as $$
  with search as (
    -- Sem acentos, em minúsculas e com a pontuação virando espaço. Assim, "%" e "_" digitados
    -- não funcionam como curinga, e "embu guacu" acha "Embu-Guaçu".
    select private.normalize_search_text(
      left(p_query, (select (value #>> '{}')::int from public.app_parameters where key = 'search_max_length'))
    ) as term
  ),
  candidates as (
    select city.id, city.name, city.state, city.search_name
    from public.cities as city
    join public.countries as country on country.id = city.country_id
    where country.iso_code = 'BR'
  )
  select candidates.id, candidates.name, candidates.state
  from candidates
  cross join search
  where char_length(search.term) >= 2
    and strpos(candidates.search_name, search.term) > 0
  order by
    candidates.search_name = search.term desc,             -- primeiro, o nome exato
    starts_with(candidates.search_name, search.term) desc, -- depois, quem começa com o termo
    candidates.search_name,
    candidates.state
  limit 10;
$$;

-- 4. A busca do "Já estive": o mundo inteiro.
create function public.search_world_cities(p_query text)
returns table (id uuid, name text, state text, country_code text, country_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  with search as (
    select private.normalize_search_text(
      left(p_query, (select (value #>> '{}')::int from public.app_parameters where key = 'search_max_length'))
    ) as term
  ),
  -- O termo vale no começo de qualquer palavra do nome: "janeiro" acha o Rio de Janeiro, e "oma" não
  -- acha Roma.
  matches as (
    select city.id, city.name, city.other_names, city.state, city.country_id, city.prominence
    from public.cities as city
    cross join search
    where char_length(search.term) >= 2
      and strpos(' ' || city.search_name, ' ' || search.term) > 0
  )
  select matches.id, matches.name, matches.state, country.iso_code, country.name
  from matches
  cross join search
  join public.countries as country on country.id = matches.country_id
  order by
    -- Primeiro, quem tem exatamente esse nome, em qualquer língua; depois, as mais conhecidas.
    exists (
      select 1
      from unnest(string_to_array(matches.name || ';' || coalesce(matches.other_names, ''), ';')) as known(name)
      where private.normalize_search_text(known.name) = search.term
    ) desc,
    matches.prominence desc,
    matches.name,
    matches.state
  limit 10;
$$;

revoke execute on function public.search_world_cities(text) from public, anon;
grant execute on function public.search_world_cities(text) to authenticated;

-- 5. As cidades marcadas. Uma linha por pessoa e cidade: marcar de novo não duplica.
create table public.marked_cities (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  city_id uuid not null references public.cities (id),
  -- O ano é opcional. O app não aceita ano futuro; o banco só barra valores absurdos.
  visited_year smallint check (visited_year between 1900 and 2100),
  created_at timestamptz not null default now(),
  primary key (user_id, city_id)
);

alter table public.marked_cities enable row level security;

-- Só a própria pessoa vê, marca, muda o ano e desmarca.
create policy marked_cities_select_own on public.marked_cities
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy marked_cities_insert_own on public.marked_cities
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy marked_cities_update_own on public.marked_cities
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy marked_cities_delete_own on public.marked_cities
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.marked_cities from anon, authenticated;
-- user_id vem do padrão (auth.uid()) e não sai pela API: ninguém escolhe de quem é a marcação. Do que
-- já foi marcado, só o ano muda.
grant select (city_id, visited_year) on table public.marked_cities to authenticated;
grant insert (city_id, visited_year) on table public.marked_cities to authenticated;
grant update (visited_year) on table public.marked_cities to authenticated;
grant delete on table public.marked_cities to authenticated;

-- 6. As cidades marcadas por quem está logado, com o que o mapa e a lista precisam. Roda com as
-- permissões da própria pessoa: é a regra de leitura acima que separa as marcações de cada um.
create function public.my_marked_cities()
returns table (
  city_id uuid,
  name text,
  state text,
  country_code text,
  country_name text,
  is_territory boolean,
  latitude double precision,
  longitude double precision,
  visited_year smallint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    city.id,
    city.name,
    city.state,
    country.iso_code,
    country.name,
    country.is_territory,
    extensions.ST_Y(city.location::extensions.geometry),
    extensions.ST_X(city.location::extensions.geometry),
    mark.visited_year
  from public.marked_cities as mark
  join public.cities as city on city.id = mark.city_id
  join public.countries as country on country.id = city.country_id
  order by city.name, city.state;
$$;

revoke execute on function public.my_marked_cities() from public, anon;
grant execute on function public.my_marked_cities() to authenticated;

-- 7. O mapa das visitas passa a usar o mesmo ponto das cidades marcadas. Sem isso, a cidade mudaria de
-- lugar no mapa quando a pessoa registrasse a primeira visita nela. O resto da função é igual.
create or replace function public.my_visited_places()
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
  )
  select
    place.id,
    place.name,
    coalesce(place.category_override, place.category),
    extensions.ST_Y(place.location::extensions.geometry),
    extensions.ST_X(place.location::extensions.geometry),
    city.id,
    city.name,
    city.state,
    extensions.ST_Y(city.location::extensions.geometry),
    extensions.ST_X(city.location::extensions.geometry),
    country.iso_code,
    latest.is_resident,
    latest.rating,
    latest.visited_on,
    counts.visit_count,
    counts.away_visit_count,
    place.status = 'closed'
  from latest
  join counts on counts.place_id = latest.place_id
  join public.places as place on place.id = latest.place_id
  join public.cities as city on city.id = place.city_id
  join public.countries as country on country.id = city.country_id
  order by latest.visited_on desc, place.name;
$$;
