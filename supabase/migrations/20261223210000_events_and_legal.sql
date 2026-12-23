-- Fatia 10, Entrega 1: eventos de produto (seção 12) e a versão nova da política, agora com os
-- Termos de Uso.

-- 1. Eventos. Cada linha é um fato de uso, com o nome da seção 12 (glossário). Ninguém lê pela API:
--    os agregados ficam no schema private, e só quem tem o banco os vê. A ligação com a pessoa depende
--    do consentimento de "análises" (seção 9.1): sem ele, o evento fica sem user_id e só conta volume.
create table public.events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete cascade,
  name text not null check (name in (
    'signup_completed', 'visit_created', 'visit_completed', 'photo_added', 'city_marked',
    'place_created', 'place_verified', 'place_merged', 'map_viewed', 'map_shared',
    'want_to_go_added', 'place_flagged', 'category_corrected', 'gallery_viewed', 'photo_reported',
    'user_followed', 'invite_sent', 'invite_accepted'
  )),
  properties jsonb not null default '{}'::jsonb check (jsonb_typeof(properties) = 'object'),
  created_at timestamptz not null default now()
);
comment on table public.events is
  'Eventos de produto (seção 12). Sem leitura nem escrita pela API; quem grava são os gatilhos e track_event. Agregados em private.weekly_metrics.';
create index events_name_created_at_idx on public.events (name, created_at);
create index events_user_id_idx on public.events (user_id) where user_id is not null;

-- RLS ligado e sem política: a API não lê nem escreve. Os gatilhos e a função abaixo rodam com as
-- permissões do dono e são o único caminho.
alter table public.events enable row level security;
revoke all on table public.events from anon, authenticated;

-- 2. A regra do consentimento, num lugar só. Roda com as permissões de quem chama; como só os
--    gatilhos e track_event a chamam, lê os consentimentos como dona.
create function private.event_user(p_user_id uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select case when exists (
    select 1
    from public.consents as consent
    where consent.user_id = p_user_id
      and consent.purpose = 'analytics'
      and consent.granted
  ) then p_user_id end;
$$;

-- 3. O gatilho que grava. Tem as permissões do dono porque a tabela não aceita escrita da API; a
--    pessoa do evento vem da linha recém-gravada, que o RLS da tabela de origem já garantiu ser dela
--    (ou do cadastro e do pipeline, que rodam como dono).
create function private.record_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_name text;
  v_properties jsonb := '{}'::jsonb;
begin
  if tg_table_name = 'profiles' then
    v_user := new.id;
    v_name := 'signup_completed';
  elsif tg_table_name = 'visits' then
    v_user := new.user_id;
    v_name := 'visit_created';
    v_properties := jsonb_build_object('visibility', new.visibility, 'is_resident', new.is_resident);
  elsif tg_table_name = 'photos' then
    v_user := new.user_id;
    v_name := 'photo_added';
    -- "Visita completa" (seção 12): hoje, a primeira foto; o comentário entra quando existir.
    if not exists (select 1 from public.photos as photo where photo.visit_id = new.visit_id and photo.id <> new.id) then
      insert into public.events (user_id, name) values (private.event_user(v_user), 'visit_completed');
    end if;
  elsif tg_table_name = 'marked_cities' then
    v_user := new.user_id;
    v_name := 'city_marked';
  elsif tg_table_name = 'places' then
    if tg_op = 'INSERT' then
      if new.created_by is null then return new; end if;
      v_user := new.created_by;
      v_name := 'place_created';
    elsif old.status = 'pending' and new.status = 'active' then
      v_name := 'place_verified';   -- do sistema: sem pessoa
    elsif old.status <> 'merged' and new.status = 'merged' then
      v_name := 'place_merged';     -- do pipeline: sem pessoa
    else
      return new;
    end if;
  elsif tg_table_name = 'place_flags' then
    v_user := new.user_id;
    v_name := case when new.kind = 'wrong_category' then 'category_corrected' else 'place_flagged' end;
    v_properties := jsonb_build_object('kind', new.kind);
  elsif tg_table_name = 'list_items' then
    select list.user_id into v_user from public.lists as list where list.id = new.list_id;
    v_name := 'want_to_go_added';
  elsif tg_table_name = 'follows' then
    v_user := new.follower_id;
    v_name := 'user_followed';
    v_properties := jsonb_build_object('status', new.status);
  elsif tg_table_name = 'content_reports' then
    if new.target_type <> 'photo' then return new; end if;
    v_user := new.reporter_id;
    v_name := 'photo_reported';
  else
    return new;
  end if;

  insert into public.events (user_id, name, properties)
  values (private.event_user(v_user), v_name, v_properties);
  return new;
end;
$$;

create trigger profiles_record_event after insert on public.profiles
  for each row execute function private.record_event();
create trigger visits_record_event after insert on public.visits
  for each row execute function private.record_event();
create trigger photos_record_event after insert on public.photos
  for each row execute function private.record_event();
create trigger marked_cities_record_event after insert on public.marked_cities
  for each row execute function private.record_event();
create trigger places_record_event after insert or update of status on public.places
  for each row execute function private.record_event();
create trigger place_flags_record_event after insert on public.place_flags
  for each row execute function private.record_event();
create trigger list_items_record_event after insert on public.list_items
  for each row execute function private.record_event();
create trigger follows_record_event after insert on public.follows
  for each row execute function private.record_event();
create trigger content_reports_record_event after insert on public.content_reports
  for each row execute function private.record_event();

-- 4. Eventos de tela, que o banco não vê acontecer: só estes três, e sempre para quem chama.
create function public.track_event(p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if p_name is null or p_name not in ('map_viewed', 'map_shared', 'gallery_viewed') then
    raise exception 'invalid_event' using errcode = '23514';
  end if;
  if not exists (select 1 from public.profiles as profile where profile.id = v_user) then
    raise exception 'profile_not_found' using errcode = '42501';
  end if;
  insert into public.events (user_id, name) values (private.event_user(v_user), p_name);
end;
$$;
revoke execute on function public.track_event(text) from public, anon;
grant execute on function public.track_event(text) to authenticated;

-- 5. O agregado semanal, fora da API. É o começo do dashboard de produto (seção 12).
create view private.weekly_metrics as
select
  date_trunc('week', event.created_at)::date as week_start,
  count(*) filter (where event.name = 'signup_completed') as signups,
  count(distinct event.user_id) filter (where event.name = 'visit_created') as active_users,
  count(*) filter (where event.name = 'visit_created') as visits,
  count(*) filter (where event.name = 'photo_added') as photos,
  count(*) filter (where event.name = 'place_created') as places_created,
  count(*) filter (where event.name = 'user_followed') as follows
from public.events as event
group by 1;

-- 6. A política mudou (eventos, seguir, bloqueios, denúncias e os Termos de Uso): versão nova,
--    registrada nos aceites a partir de agora.
update public.app_parameters
set value = '"2026-12-rascunho"'
where key = 'privacy_policy_version';

-- 7. "Exportar meus dados" leva os eventos ligados à pessoa.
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
    ), '[]'::jsonb),

    'blocked', coalesce((
      select jsonb_agg(jsonb_build_object('username', profile.username, 'created_at', block.created_at)
        order by block.created_at)
      from public.blocks as block
      join public.profiles as profile on profile.id = block.blocked_id
      where block.blocker_id = (select me.id from me)
    ), '[]'::jsonb),

    'reports', coalesce((
      select jsonb_agg(jsonb_build_object(
        'target_type', report.target_type,
        'target_id', report.target_id,
        'reason', report.reason,
        'status', report.status,
        'created_at', report.created_at,
        'reviewed_at', report.reviewed_at
      ) order by report.created_at)
      from public.content_reports as report
      where report.reporter_id = (select me.id from me)
    ), '[]'::jsonb),

    'events', coalesce((
      select jsonb_agg(jsonb_build_object('name', event.name, 'properties', event.properties, 'created_at', event.created_at)
        order by event.created_at)
      from public.events as event
      where event.user_id = (select me.id from me)
    ), '[]'::jsonb)
  ) end;
$$;
