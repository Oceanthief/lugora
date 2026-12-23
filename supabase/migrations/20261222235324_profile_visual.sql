-- Fatia 8, Entrega 3: o visual do perfil (seção 7.12; identidade.md, "Perfil"). A bio, os quatro
-- lugares favoritos, as fotos para quem pode ver a visita e o selo "1º a registrar" (seção 7.2).

-- 1. A bio do perfil: um texto curto, opcional, que qualquer pessoa logada lê, como o nome e o @.
alter table public.profiles
  add column bio text check (bio is null or char_length(btrim(bio)) between 1 and 160);

grant update (bio) on table public.profiles to authenticated;

-- 2. O @ "favoritos" passa a ser endereço do perfil (/perfil/favoritos): fica reservado, como os outros.
alter table public.profiles drop constraint profiles_username_reserved;
alter table public.profiles
  add constraint profiles_username_reserved check (username not in ('completar', 'ja-estive', 'favoritos'));

-- 3. Quantos favoritos cabem no perfil.
insert into public.app_parameters (key, value, description) values
  ('profile_max_favorites', '4', 'Lugares favoritos no topo do perfil (identidade.md, Perfil).');

-- 4. Os favoritos: uma linha por posição. Só lugar que a pessoa visitou pode ser favorito; o gatilho
--    confere, e também o limite do parâmetro. A nota e a foto do favorito saem das visitas.
create table public.favorite_places (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  place_id uuid not null references public.places (id),
  position smallint not null check (position >= 1),
  created_at timestamptz not null default now(),
  primary key (user_id, position),
  unique (user_id, place_id)
);

create index favorite_places_place_id_idx on public.favorite_places (place_id);

create function private.check_favorite_place()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.position > (select (parameter.value #>> '{}')::int from public.app_parameters as parameter where parameter.key = 'profile_max_favorites') then
    raise exception 'too_many_favorites' using errcode = '23514';
  end if;
  -- Roda com as permissões de quem grava: só as próprias visitas aparecem.
  if not exists (select 1 from public.visits as visit where visit.user_id = new.user_id and visit.place_id = new.place_id) then
    raise exception 'favorite_place_not_visited' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger favorite_places_check
  before insert or update on public.favorite_places
  for each row execute function private.check_favorite_place();

alter table public.favorite_places enable row level security;

-- A dona vê os seus. Os outros veem um favorito só se puderem ver alguma visita dela ao lugar: a
-- consulta a visits passa pela política de visits, que já aplica a regra de visibilidade (ADR 0019).
create policy favorite_places_select_visible on public.favorite_places
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.visits as visit
      where visit.user_id = favorite_places.user_id and visit.place_id = favorite_places.place_id
    )
  );

create policy favorite_places_insert_own on public.favorite_places
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy favorite_places_delete_own on public.favorite_places
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Sem política de update: a lista é trocada inteira pela função abaixo.

grant select (user_id, place_id, position) on table public.favorite_places to authenticated;
grant insert (place_id, position) on table public.favorite_places to authenticated;
grant delete on table public.favorite_places to authenticated;

-- Troca a lista inteira, na ordem recebida, de uma vez só. Roda com as permissões de quem chama:
-- o RLS e o gatilho valem do mesmo jeito.
create function public.set_favorite_places(p_place_ids uuid[])
returns void
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_max int := (select (parameter.value #>> '{}')::int from public.app_parameters as parameter where parameter.key = 'profile_max_favorites');
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if p_place_ids is null then
    raise exception 'invalid_favorites' using errcode = '22023';
  end if;
  if cardinality(p_place_ids) > v_max then
    raise exception 'too_many_favorites' using errcode = '23514';
  end if;
  if (select count(distinct place_id) from unnest(p_place_ids) as place_id) <> cardinality(p_place_ids) then
    raise exception 'duplicate_favorite' using errcode = '23505';
  end if;

  delete from public.favorite_places where user_id = (select auth.uid());
  insert into public.favorite_places (place_id, position)
  select place_id, ordinality
  from unnest(p_place_ids) with ordinality as chosen (place_id, ordinality);
end;
$$;

revoke execute on function public.set_favorite_places(uuid[]) from public, anon;
grant execute on function public.set_favorite_places(uuid[]) to authenticated;

-- 5. As fotos acompanham a visita (seção 7.6): quem pode ver a visita vê as fotos dela. A consulta a
--    visits passa pela política de visits, então a regra fica num lugar só (ADR 0019). A dona continua
--    vendo as suas, porque vê as próprias visitas. Enviar e tirar continuam só com a dona.
drop policy photos_select_own on public.photos;
create policy photos_select_visible on public.photos
  for select to authenticated
  using (exists (select 1 from public.visits as visit where visit.id = photos.visit_id));

-- O arquivo no Storage segue a foto: só sai link de arquivo cujo cadastro a pessoa pode ler.
drop policy photos_objects_select_own on storage.objects;
create policy photos_objects_select_visible on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos'
    and exists (
      select 1 from public.photos as photo
      where objects.name in (photo.path, photo.thumbnail_path)
    )
  );

-- 6. O selo "1º a registrar" (seção 7.2): a primeira visita registrada no Lugora a cada lugar. Roda com
--    as permissões do dono porque compara a hora do registro (created_at), que a API esconde (ADR 0011).
--    É segura porque devolve só ids de visitas que quem chama já pode ver: as próprias ou as visíveis
--    (teste de aceitação 9: o selo de uma visita "só eu" não aparece para os outros).
create index visits_place_created_idx on public.visits (place_id, created_at, id);

create function public.first_to_register_visits(p_username text)
returns table (visit_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select (select auth.uid()) as id
  ),
  owner as (
    select profile.id
    from public.profiles as profile
    where profile.username = p_username
      and (select viewer.id from viewer) is not null
      and exists (select 1 from public.profiles_private as me where me.user_id = (select viewer.id from viewer))
  )
  select visit.id
  from owner
  join public.visits as visit on visit.user_id = owner.id
  where (visit.user_id = (select viewer.id from viewer)
      or private.visit_visible_to_viewer(visit.user_id, visit.visibility, visit.publish_at))
    and not exists (
      select 1 from public.visits as earlier
      where earlier.place_id = visit.place_id
        and (earlier.created_at, earlier.id) < (visit.created_at, visit.id)
    );
$$;

revoke execute on function public.first_to_register_visits(text) from public, anon;
grant execute on function public.first_to_register_visits(text) to authenticated;

-- 7. "Ver como os outros veem" (seção 9.3): quais das próprias visitas uma desconhecida já vê, isto é,
--    públicas e já publicadas. A data de publicação não sai pela API (ADR 0011), então a conferência
--    roda com as permissões do dono. É segura porque só devolve ids de visitas de quem chama.
create function public.my_published_visits()
returns table (visit_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select visit.id
  from public.visits as visit
  where visit.user_id = (select auth.uid())
    and visit.visibility = 'public'
    and visit.publish_at <= now();
$$;

revoke execute on function public.my_published_visits() from public, anon;
grant execute on function public.my_published_visits() to authenticated;

-- 8. Exportar meus dados (seção 9.1) passa a levar a bio e os favoritos. O resto é igual.
create or replace function public.export_my_data()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (select auth.uid()) as id
  )
  select case when (select me.id from me) is null then null else jsonb_build_object(
    'exported_at', now(),

    'account', (
      select jsonb_build_object('email', account.email, 'created_at', account.created_at)
      from auth.users as account
      where account.id = (select me.id from me)
    ),

    'profile', (
      select jsonb_build_object('name', profile.name, 'username', profile.username, 'bio', profile.bio, 'created_at', profile.created_at)
      from public.profiles as profile
      where profile.id = (select me.id from me)
    ),

    'private_profile', (
      select jsonb_build_object(
        'home_city', jsonb_build_object('name', city.name, 'state', city.state, 'country', country.iso_code),
        'age_confirmed_at', private.age_confirmed_at,
        'default_visibility', private.default_visibility,
        'show_home_city', private.show_home_city
      )
      from public.profiles_private as private
      join public.cities as city on city.id = private.home_city_id
      join public.countries as country on country.id = city.country_id
      where private.user_id = (select me.id from me)
    ),

    'consents', coalesce((
      select jsonb_agg(jsonb_build_object(
        'purpose', consent.purpose,
        'policy_version', consent.policy_version,
        'granted', consent.granted,
        'created_at', consent.created_at,
        'updated_at', consent.updated_at
      ) order by consent.created_at, consent.purpose)
      from public.consents as consent
      where consent.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'visits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', visit.id,
        'place', jsonb_build_object('id', place.id, 'name', place.name, 'city', city.name, 'country', country.iso_code),
        'visited_on', visit.visited_on,
        'rating', visit.rating,
        'visibility', visit.visibility,
        'publish_at', visit.publish_at,
        'is_resident', visit.is_resident,
        'trip_id', visit.trip_id,
        'created_at', visit.created_at,
        'occasions', coalesce((
          select jsonb_agg(visit_tag.tag_id order by visit_tag.tag_id)
          from public.visit_tags as visit_tag
          where visit_tag.visit_id = visit.id
        ), '[]'::jsonb)
      ) order by visit.visited_on, visit.created_at)
      from public.visits as visit
      join public.places as place on place.id = visit.place_id
      left join public.cities as city on city.id = place.city_id
      left join public.countries as country on country.id = city.country_id
      where visit.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'trips', coalesce((
      select jsonb_agg(jsonb_build_object('id', trip.id, 'created_at', trip.created_at, 'closes_at', trip.closes_at)
        order by trip.created_at)
      from public.trips as trip
      where trip.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'lists', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', list.kind,
        'created_at', list.created_at,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object(
            'place', jsonb_build_object('id', place.id, 'name', place.name),
            'source_url', item.source_url,
            'created_at', item.created_at
          ) order by item.created_at)
          from public.list_items as item
          join public.places as place on place.id = item.place_id
          where item.list_id = list.id
        ), '[]'::jsonb)
      ) order by list.created_at)
      from public.lists as list
      where list.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'marked_cities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'city', jsonb_build_object('name', city.name, 'state', city.state, 'country', country.iso_code),
        'visited_year', marked.visited_year,
        'created_at', marked.created_at
      ) order by marked.created_at)
      from public.marked_cities as marked
      join public.cities as city on city.id = marked.city_id
      join public.countries as country on country.id = city.country_id
      where marked.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'place_flags', coalesce((
      select jsonb_agg(jsonb_build_object(
        'place', jsonb_build_object('id', place.id, 'name', place.name),
        'kind', flag.kind,
        'suggested_category', flag.suggested_category,
        'status', flag.status,
        'created_at', flag.created_at,
        'resolved_at', flag.resolved_at
      ) order by flag.created_at)
      from public.place_flags as flag
      join public.places as place on place.id = flag.place_id
      where flag.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'places_created', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', place.id,
        'name', place.name,
        'category', coalesce(place.category_override, place.category),
        'latitude', extensions.ST_Y(place.location::extensions.geometry),
        'longitude', extensions.ST_X(place.location::extensions.geometry),
        'status', place.status,
        'created_at', place.created_at
      ) order by place.created_at)
      from public.places as place
      where place.created_by = (select me.id from me)
    ), '[]'::jsonb),

    'photos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', photo.id,
        'visit_id', photo.visit_id,
        'path', photo.path,
        'thumbnail_path', photo.thumbnail_path,
        'width', photo.width,
        'height', photo.height,
        'position', photo.position,
        'alt_text', photo.alt_text,
        'show_in_gallery', photo.show_in_gallery,
        'created_at', photo.created_at
      ) order by photo.created_at, photo.position)
      from public.photos as photo
      where photo.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'favorite_places', coalesce((
      select jsonb_agg(jsonb_build_object(
        'place', jsonb_build_object('id', place.id, 'name', place.name),
        'position', favorite.position,
        'created_at', favorite.created_at
      ) order by favorite.position)
      from public.favorite_places as favorite
      join public.places as place on place.id = favorite.place_id
      where favorite.user_id = (select me.id from me)
    ), '[]'::jsonb),

    'following', coalesce((
      select jsonb_agg(jsonb_build_object('username', profile.username, 'status', follow.status, 'created_at', follow.created_at)
        order by follow.created_at)
      from public.follows as follow
      join public.profiles as profile on profile.id = follow.followee_id
      where follow.follower_id = (select me.id from me)
    ), '[]'::jsonb),

    'followers', coalesce((
      select jsonb_agg(jsonb_build_object('username', profile.username, 'status', follow.status, 'created_at', follow.created_at)
        order by follow.created_at)
      from public.follows as follow
      join public.profiles as profile on profile.id = follow.follower_id
      where follow.followee_id = (select me.id from me)
    ), '[]'::jsonb)
  ) end;
$$;

revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
