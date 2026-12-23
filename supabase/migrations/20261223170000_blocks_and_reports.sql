-- Fatia 9, Entrega 3: bloquear e denunciar (seção 7.13). Decisão do Victor em 23/12/2026: o bloqueio
-- é em mão dupla, os dois deixam de se ver. A denúncia tem motivo fixo, sem texto livre, e só quem
-- denunciou a vê; o Victor revisa no Studio, só com leitura.

-- 1. Bloqueios. Quem bloqueia é sempre quem está logado; cada pessoa vê e desfaz só os próprios.
create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index blocks_blocked_id_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;

create policy blocks_select_own on public.blocks
  for select to authenticated
  using (blocker_id = (select auth.uid()));

create policy blocks_insert_own on public.blocks
  for insert to authenticated
  with check (blocker_id = (select auth.uid()));

create policy blocks_delete_own on public.blocks
  for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- Sem update: bloqueio se faz e se desfaz. A hora não sai pela API.
revoke all on table public.blocks from anon, authenticated;
grant select (blocked_id) on table public.blocks to authenticated;
grant insert (blocked_id) on table public.blocks to authenticated;
grant delete on table public.blocks to authenticated;

-- 2. Há bloqueio entre duas pessoas, em qualquer direção? Roda com as permissões do dono porque quem
--    foi bloqueado não pode ler o bloqueio (ele nem fica sabendo), mas as regras de visibilidade
--    precisam da resposta. É segura porque só devolve verdadeiro ou falso e fica no schema private,
--    que a API não expõe. O teste 00_guardrails lista as funções assim.
create function private.is_blocked_between(p_one uuid, p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.blocks as block
    where (block.blocker_id = p_one and block.blocked_id = p_other)
       or (block.blocker_id = p_other and block.blocked_id = p_one)
  );
$$;

revoke execute on function private.is_blocked_between(uuid, uuid) from public, anon;
grant execute on function private.is_blocked_between(uuid, uuid) to authenticated;

-- 3. Bloquear desfaz o seguir nas duas direções. Roda com as permissões de quem bloqueia, que a
--    política de follows já deixa apagar as próprias relações.
create function private.undo_follows_on_block()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.follows
    where (follower_id = new.blocker_id and followee_id = new.blocked_id)
       or (follower_id = new.blocked_id and followee_id = new.blocker_id);
  return new;
end;
$$;

create trigger blocks_undo_follows
  after insert on public.blocks
  for each row execute function private.undo_follows_on_block();

-- 4. O perfil some para quem foi bloqueado, e vice-versa: a política de profiles passa a conferir o
--    bloqueio, e com ela tudo o que junta perfis (feed, listas, busca de pessoas, seguir).
drop policy profiles_select_signed_up on public.profiles;
create policy profiles_select_signed_up on public.profiles
  for select to authenticated
  using (
    (select exists (
      select 1 from public.profiles_private as private
      where private.user_id = (select auth.uid())
    ))
    and not private.is_blocked_between(profiles.id, (select auth.uid()))
  );

-- 5. As visitas também: a regra compartilhada (ADR 0019) ganha o bloqueio, e com ela a política de
--    visits, o feed, as fotos, os favoritos e os agregados do perfil.
create or replace function private.visit_visible_to_viewer(p_owner_id uuid, p_visibility text, p_publish_at timestamptz)
returns boolean
language sql
stable
security invoker
as $$
  select
    p_publish_at <= now()
    and (
      p_visibility = 'public'
      or (
        p_visibility = 'followers'
        and exists (
          select 1
          from public.follows as follow
          where follow.follower_id = (select auth.uid())
            and follow.followee_id = p_owner_id
            and follow.status = 'active'
        )
      )
    )
    -- Só quem concluiu o cadastro (18+) vê os outros.
    and exists (
      select 1 from public.profiles_private as me
      where me.user_id = (select auth.uid())
    )
    -- Bloqueio em mão dupla (Fatia 9, Entrega 3): nenhum dos dois vê o outro.
    and not private.is_blocked_between(p_owner_id, (select auth.uid()));
$$;

-- 6. As funções que acham o perfil pelo @ com as permissões do dono param de achá-lo quando há bloqueio.
create or replace function public.profile_summary(p_username text)
returns table (
  user_id uuid,
  name text,
  username text,
  home_city_name text,
  home_city_state text,
  countries integer,
  cities integer,
  places integer,
  visits integer,
  travel_visits integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select (select auth.uid()) as id
  ),
  owner as (
    select profile.id, profile.name, profile.username, settings.show_home_city, settings.home_city_id
    from public.profiles as profile
    join public.profiles_private as settings on settings.user_id = profile.id
    where profile.username = p_username
      and (select viewer.id from viewer) is not null
      and exists (select 1 from public.profiles_private as me where me.user_id = (select viewer.id from viewer))
      -- Bloqueio em mão dupla (Fatia 9, Entrega 3): o perfil some para quem foi bloqueado, e vice-versa.
      and not private.is_blocked_between(profile.id, (select viewer.id from viewer))
  ),
  visible as (
    select visit.place_id, visit.is_resident, place.city_id, city.country_id, country.iso_code
    from owner
    join public.visits as visit on visit.user_id = owner.id
    join public.places as place on place.id = visit.place_id
    join public.cities as city on city.id = place.city_id
    join public.countries as country on country.id = city.country_id
    where private.visit_visible_to_viewer(visit.user_id, visit.visibility, visit.publish_at)
  )
  select
    owner.id,
    owner.name,
    owner.username,
    case when owner.show_home_city then home.name end,
    case when owner.show_home_city then home.state end,
    -- Área em disputa não conta como país (ADR 0016): o código X, fora dos quatro que contam.
    (select count(distinct visible.country_id) from visible
      where visible.iso_code !~ '^X[A-Z]$' or visible.iso_code in ('XE', 'XJ', 'XK', 'XS'))::integer,
    (select count(distinct visible.city_id) from visible)::integer,
    (select count(distinct visible.place_id) from visible)::integer,
    (select count(*) from visible)::integer,
    (select count(*) from visible where not visible.is_resident)::integer
  from owner
  left join public.cities as home on home.id = owner.home_city_id;
$$;

create or replace function public.profile_map(p_username text)
returns table (
  city_id uuid,
  name text,
  state text,
  country_code text,
  country_name text,
  latitude double precision,
  longitude double precision,
  places integer
)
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
      -- Bloqueio em mão dupla (Fatia 9, Entrega 3): o perfil some para quem foi bloqueado, e vice-versa.
      and not private.is_blocked_between(profile.id, (select viewer.id from viewer))
  ),
  visible as (
    select distinct visit.place_id, place.city_id
    from owner
    join public.visits as visit on visit.user_id = owner.id
    join public.places as place on place.id = visit.place_id
    where private.visit_visible_to_viewer(visit.user_id, visit.visibility, visit.publish_at)
  )
  select
    city.id,
    city.name,
    city.state,
    country.iso_code,
    country.name,
    extensions.ST_Y(city.location::extensions.geometry),
    extensions.ST_X(city.location::extensions.geometry),
    count(*)::integer
  from visible
  join public.cities as city on city.id = visible.city_id
  join public.countries as country on country.id = city.country_id
  group by city.id, city.name, city.state, country.iso_code, country.name, city.location
  order by count(*) desc, city.name, city.state;
$$;

create or replace function public.first_to_register_visits(p_username text)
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
      -- Bloqueio em mão dupla (Fatia 9, Entrega 3): o perfil some para quem foi bloqueado, e vice-versa.
      and not private.is_blocked_between(profile.id, (select viewer.id from viewer))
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

create or replace function public.follow_counts(p_username text)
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
    and exists (select 1 from public.profiles_private as me where me.user_id = (select auth.uid()))
    and not private.is_blocked_between(profile.id, (select auth.uid()));
$$;

-- 7. As pessoas que a própria pessoa bloqueou, com nome e @, para desbloquear. Roda com as permissões
--    do dono porque a política de profiles esconde dela quem ela bloqueou. É segura porque só devolve
--    os bloqueios de auth.uid(). O teste 00_guardrails lista as funções assim.
create function public.my_blocked_people()
returns table (user_id uuid, name text, username text)
language sql
stable
security definer
set search_path = ''
as $$
  select profile.id, profile.name, profile.username
  from public.blocks as block
  join public.profiles as profile on profile.id = block.blocked_id
  where block.blocker_id = (select auth.uid())
    and (select auth.uid()) is not null
  order by profile.name, profile.username;
$$;

revoke execute on function public.my_blocked_people() from public, anon;
grant execute on function public.my_blocked_people() to authenticated;

-- 8. Denúncias de perfil, visita ou foto, com motivo fixo. Uma por pessoa e alvo. Só quem denunciou
--    lê a própria denúncia (para a tela dizer "você já denunciou"); o andamento fica com a revisão.
create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'visit', 'photo')),
  target_id uuid not null,
  reason text not null check (reason in ('spam', 'offensive', 'private_info', 'other')),
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (reporter_id, target_type, target_id),
  constraint content_reports_reviewed_has_date check ((status = 'pending') = (reviewed_at is null))
);

create index content_reports_target_idx on public.content_reports (target_type, target_id);

alter table public.content_reports enable row level security;

create policy content_reports_select_own on public.content_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));

create policy content_reports_insert_own on public.content_reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- Sem update nem delete pela API: a revisão é feita fora dela.
revoke all on table public.content_reports from anon, authenticated;
grant select (target_type, target_id, reason) on table public.content_reports to authenticated;
grant insert (target_type, target_id, reason) on table public.content_reports to authenticated;

-- O alvo precisa existir e ser visível para quem denuncia (pelas políticas, porque o gatilho roda com
-- as permissões dela), e não pode ser conteúdo próprio.
create function private.check_report_target()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid;
begin
  if new.target_type = 'profile' then
    select profile.id into owner_id from public.profiles as profile where profile.id = new.target_id;
  elsif new.target_type = 'visit' then
    select visit.user_id into owner_id from public.visits as visit where visit.id = new.target_id;
  elsif new.target_type = 'photo' then
    -- A API não lê photos.user_id; a dona vem pela visita, com a mesma política.
    select visit.user_id into owner_id
      from public.photos as photo
      join public.visits as visit on visit.id = photo.visit_id
     where photo.id = new.target_id;
  else
    -- Tipo desconhecido: deixa o check da tabela recusar.
    return new;
  end if;

  if owner_id is null then
    raise exception 'target_not_found' using errcode = '42501';
  end if;
  if owner_id = new.reporter_id then
    raise exception 'own_content' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger content_reports_check_target
  before insert on public.content_reports
  for each row execute function private.check_report_target();

-- 9. "Exportar meus dados" leva os bloqueios e as denúncias feitas.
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
    ), '[]'::jsonb)
  ) end;
$$;
