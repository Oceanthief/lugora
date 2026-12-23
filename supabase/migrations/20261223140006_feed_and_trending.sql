-- Fatia 9, Entrega 2: feed cronológico e "Em alta na cidade" (seções 7.13 e 7.5; decisões de
-- 04/12/2026 e 23/12/2026).

-- 1. Parâmetros: o tamanho da página do feed e a regra do "Em alta".
insert into public.app_parameters (key, value, description) values
  ('feed_page_size', '20', 'Feed: visitas por página, com "Carregar mais" (seção 7.13).'),
  ('trending_window_days', '28', 'Em alta: janela, em dias, das visitas que contam (decisão de 04/12/2026, 4 semanas).'),
  ('trending_min_people', '2', 'Em alta: mínimo de pessoas diferentes para um lugar entrar.'),
  ('trending_max_places', '8', 'Em alta: quantos lugares a fileira mostra.');

-- 2. O feed: as visitas de quem a pessoa segue, em ordem de data da visita. A view roda com as
--    permissões de quem consulta (security_invoker), então herda a política de visits: só o que
--    quem vê pode ver (ADR 0019), já publicado, e só de relações aceitas (follows é lida pela política
--    de quem segue). As próprias visitas ficam de fora: elas têm o Diário.
create view public.feed_visits
with (security_invoker = true)
as
  select visit.id, visit.user_id, visit.place_id, visit.visited_on, visit.rating
  from public.visits as visit
  where visit.user_id <> (select auth.uid())
    and exists (
      select 1
      from public.follows as follow
      where follow.follower_id = (select auth.uid())
        and follow.followee_id = visit.user_id
        and follow.status = 'active'
    );

revoke all on table public.feed_visits from anon;
grant select on table public.feed_visits to authenticated;

-- 3. "Em alta na cidade": os lugares da cidade de residência de quem vê com mais pessoas diferentes
--    nas últimas semanas, contando só visitas públicas e já publicadas (seção 9.3: números públicos
--    só com visitas públicas). Roda com as permissões do dono porque a data de publicação não sai
--    pela API (ADR 0011) e porque a cidade de residência fica em profiles_private. É segura porque só
--    devolve lugares com contagens de pessoas (nunca quem), só de visitas públicas, só para quem
--    concluiu o cadastro, e a cidade usada é a da própria pessoa que chama. A foto é a de uma visita
--    pública, que o Storage já deixa quem está logado ver. O teste 00_guardrails lista as funções assim.
create function public.trending_places()
returns table (
  place_id uuid,
  name text,
  category text,
  city_name text,
  people integer,
  photo_id uuid,
  photo_path text,
  photo_thumbnail_path text,
  photo_width integer,
  photo_height integer,
  photo_alt_text text
)
language sql
stable
security definer
set search_path = ''
as $$
  with settings as (
    select
      (select (value #>> '{}')::int from public.app_parameters where key = 'trending_window_days') as window_days,
      (select (value #>> '{}')::int from public.app_parameters where key = 'trending_min_people') as min_people,
      (select (value #>> '{}')::int from public.app_parameters where key = 'trending_max_places') as max_places
  ),
  viewer as (
    select me.home_city_id
    from public.profiles_private as me
    where me.user_id = (select auth.uid())
  ),
  counted as (
    select visit.place_id, count(distinct visit.user_id)::integer as people
    from public.visits as visit
    join public.places as place on place.id = visit.place_id
    where place.city_id = (select home_city_id from viewer)
      and visit.visibility = 'public'
      and visit.publish_at <= now()
      and visit.visited_on >= current_date - (select window_days from settings)
    group by visit.place_id
    having count(distinct visit.user_id) >= (select min_people from settings)
  )
  select
    place.id,
    place.name,
    coalesce(place.category_override, place.category),
    city.name,
    counted.people,
    photo.id,
    photo.path,
    photo.thumbnail_path,
    photo.width,
    photo.height,
    photo.alt_text
  from counted
  join public.places as place on place.id = counted.place_id
  join public.cities as city on city.id = place.city_id
  left join lateral (
    select picture.id, picture.path, picture.thumbnail_path, picture.width, picture.height, picture.alt_text
    from public.photos as picture
    join public.visits as pictured on pictured.id = picture.visit_id
    where pictured.place_id = place.id
      and pictured.visibility = 'public'
      and pictured.publish_at <= now()
    order by pictured.visited_on desc, picture.position
    limit 1
  ) as photo on true
  order by counted.people desc, place.name
  limit (select max_places from settings);
$$;

revoke execute on function public.trending_places() from public, anon;
grant execute on function public.trending_places() to authenticated;
